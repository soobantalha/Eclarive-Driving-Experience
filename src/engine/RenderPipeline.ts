import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GraphicsQuality } from '../types/game';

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
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    this.composer = composer;
    this.bloomPass = bloomPass;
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
    this.composer = null;
    this.usePost = false;
  }
}
