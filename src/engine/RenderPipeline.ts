import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GraphicsQuality } from '../types/game';

/**
 * Restrained automotive film post-pass:
 * - Subtle edge velocity radial blur at high speed / nitro
 * - Minimal chromatic aberration fringe only at extreme speeds (keeps road razor sharp!)
 * - Soft optical cinema vignette preserving dashboard & lane visibility
 */
const CinemaSpeedShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSpeedBlur: { value: 0.0 },
    uChroma: { value: 0.0 },
    uVignette: { value: 0.16 },
    uExposureBoost: { value: 1.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSpeedBlur;
    uniform float uChroma;
    uniform float uVignette;
    uniform float uExposureBoost;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      float edgeMask = smoothstep(0.08, 0.52, r2);

      // Restrained directional radial streak near viewport edges during extreme speed / nitro
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      if (uSpeedBlur > 0.001 && edgeMask > 0.01) {
        vec2 dir = centered * (uSpeedBlur * 0.022 * edgeMask);
        vec3 s1 = texture2D(tDiffuse, clamp(vUv - dir, 0.0, 1.0)).rgb;
        vec3 s2 = texture2D(tDiffuse, clamp(vUv - dir * 2.0, 0.0, 1.0)).rgb;
        col = col * 0.52 + s1 * 0.30 + s2 * 0.18;
      }

      // Subtle lateral chromatic aberration on outer edge only at extreme speeds
      if (uChroma > 0.0001 && edgeMask > 0.01) {
        vec2 off = centered * (uChroma * 0.005 * edgeMask);
        float r = texture2D(tDiffuse, clamp(vUv + off, 0.0, 1.0)).r;
        float b = texture2D(tDiffuse, clamp(vUv - off, 0.0, 1.0)).b;
        col.r = mix(col.r, r, 0.72);
        col.b = mix(col.b, b, 0.72);
      }

      // Subtle optical cinema vignette & controlled highlight lift
      float vig = 1.0 - r2 * uVignette;
      col *= vig * uExposureBoost;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/**
 * ÉCLARIVE 1.1 Render Pipeline
 *
 * Uses Three.js WebGL2 with a modern HDR post-processing chain on High/Ultra:
 *   RenderPass (linear HDR) -> UnrealBloomPass (controlled, high threshold) -> OutputPass (ACES + sRGB)
 * Low/Medium use a direct forward render to keep phones and integrated GPUs at a stable frame rate.
 * A WebGPU path is intentionally NOT forced: Three r170 WebGPURenderer is experimental and does not
 * support the mature post-processing stack or every material used by the procedural fleet.
 */
export class RenderPipeline {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private cinemaPass: ShaderPass | null = null;

  private usePost = false;
  private width = 1;
  private height = 1;
  private pixelRatio = 1;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
  }

  public setQuality(
    quality: GraphicsQuality,
    pixelRatio: number,
    width: number,
    height: number
  ) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.pixelRatio = Math.max(0.5, pixelRatio);

    const wantPost = (quality === 'high' || quality === 'ultra') && this.renderer.extensions.has('EXT_color_buffer_float');
    if (!wantPost && this.composer) this.dispose();
    if (wantPost) {
      if (!this.composer) this.createComposer();
      if (this.composer) {
        this.composer.setPixelRatio(this.pixelRatio);
        this.composer.setSize(this.width, this.height);
      }
      if (this.bloomPass) {
        this.bloomPass.strength = quality === 'ultra' ? 0.42 : 0.28;
        this.bloomPass.radius = quality === 'ultra' ? 0.68 : 0.56;
        this.bloomPass.threshold = quality === 'ultra' ? 0.74 : 0.78;
      }
      this.camera.layers.enable(0);
    }
    this.usePost = wantPost && this.composer !== null;
  }

  private createComposer() {
    const w = Math.max(1, Math.floor(this.width * this.pixelRatio));
    const h = Math.max(1, Math.floor(this.height * this.pixelRatio));


    const target = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: 0,
      depthBuffer: true,
      stencilBuffer: false,
    });

    const composer = new EffectComposer(this.renderer, target);
    composer.setPixelRatio(this.pixelRatio);
    composer.setSize(this.width, this.height);

    const renderPass = new RenderPass(this.scene, this.camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, this.width >> 1), Math.max(1, this.height >> 1)),
      0.28,
      0.58,
      0.78
    );
    const cinemaPass = new ShaderPass(CinemaSpeedShader);
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(cinemaPass);
    composer.addPass(outputPass);

    this.composer = composer;
    this.bloomPass = bloomPass;
    this.cinemaPass = cinemaPass;
  }

  public setSpeedFx(speedRatio: number, nitroActive: boolean, enabled = true) {
    if (!this.cinemaPass) return;
    if (!enabled) {
      this.cinemaPass.uniforms.uSpeedBlur.value = 0;
      this.cinemaPass.uniforms.uChroma.value = 0;
      this.cinemaPass.uniforms.uVignette.value = 0.12;
      return;
    }
    const over = Math.max(0, speedRatio - 0.55);
    this.cinemaPass.uniforms.uSpeedBlur.value = Math.min(1.0, over * 1.15 + (nitroActive ? 0.55 : 0));
    this.cinemaPass.uniforms.uChroma.value = Math.min(1.0, Math.max(0, speedRatio - 0.72) * 1.2 + (nitroActive ? 0.65 : 0));
    this.cinemaPass.uniforms.uVignette.value = 0.15 + (nitroActive ? 0.09 : 0);
  }

  public render() {
    if (this.usePost && this.composer) {
      this.composer.render();
      return;
    }
    this.renderer.render(this.scene, this.camera);
  }

  public dispose() {
    if (this.composer) {
      this.composer.passes.forEach((pass) => pass.dispose?.());
      this.composer.dispose();
    }
    this.bloomPass = null;
    this.cinemaPass = null;
    this.composer = null;
    this.usePost = false;
  }
}
