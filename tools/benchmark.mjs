// Run with Vite on 127.0.0.1:5181. Uses an isolated browser profile.
import { build } from 'esbuild';
import { chromium } from '../qa-local/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const gpu of [false, true]) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(e.message));
    await page.route('**/benchmark.html', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
    );
    await page.goto('http://127.0.0.1:5181/benchmark.html');
    const result = await build({
      bundle: true,
      write: false,
      stdin: {
        resolveDir: process.cwd(),
        contents: `
 import * as T from '${gpu ? 'three/webgpu' : 'three'}'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 window.measure=async()=>{
 const renderer=new T.${gpu ? 'WebGPURenderer' : 'WebGLRenderer'}({antialias:false})
 ${gpu ? 'await renderer.init(); if(!renderer.backend.isWebGPUBackend)return "WebGPU unavailable";' : ''}
 renderer.setSize(960,540)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,960/540,.1,500)
 const car=(await new GLTFLoader().loadAsync('/local-models/r8.glb')).scene
 const sun=new T.DirectionalLight(0xffffff,2)
 sun.position.set(4,6,2)
 scene.add(car,sun,new T.HemisphereLight(0xeedddd,0x334455,1.5))
 const road=new T.Mesh(new T.BoxGeometry(18,.1,200),new T.MeshStandardMaterial({color:0x303138}))
 road.position.set(0,-.06,-90)
 scene.add(road)
 const geo=new T.BoxGeometry(8,18,9),mat=new T.MeshStandardMaterial({color:0x667890,metalness:.4})
 for(let i=0;i<30;i++){
 const b=new T.Mesh(geo,mat)
 b.position.set(i%2?16:-16,8,-Math.floor(i/2)*12)
 scene.add(b)
 }
 let last=0,frames=[]
 for(let i=0;i<115;i++){
 await new Promise(requestAnimationFrame)
 camera.position.set(Math.sin(i*.05)*3,2,6)
 camera.lookAt(0,.8,0)
 renderer.render(scene,camera)
 const now=performance.now()
 if(i>=25)frames.push(now-last)
 last=now
 }
 frames.sort((a,b)=>a-b)
 return {fps:Math.round(90000/frames.reduce((a,b)=>a+b)),median:frames[45],p95:frames[85]}
 }`,
      },
    });
    await page.evaluate(result.outputFiles[0].text);
    console.log(gpu ? 'WebGPU' : 'WebGL2', await page.evaluate(() => window.measure()));
    await page.close();
  }
} finally {
  await browser.close();
}
