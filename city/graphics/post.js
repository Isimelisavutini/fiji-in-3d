/*
  The glow on lights and neon (bloom), drawn after the scene. Only on High and Ultra quality; on Low and
  Medium the frame is drawn straight, as before. Stronger at night, when street lights, lit windows,
  signs and headlights are the brightest things on screen.

  createPost(renderer, scene, camera) -> { render(), setNight(0..1) }
*/
import * as THREE from '../shared/three.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { quality, onGraphicsChange } from './index.js';

export function createPost(renderer, scene, camera) {
  let composer = null, bloom = null, night = 0;
  const size = new THREE.Vector2();

  function build() {
    if (composer) { composer.dispose(); composer = null; bloom = null; }
    if (!quality().bloom) return;
    renderer.getSize(size);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    // half-resolution glow: soft, and cheap enough for laptops
    bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.3, 0.55, 0.9);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());          // tone mapping and colour, as the plain render does
    setNight(night);
  }
  function setNight(n) {
    night = n;
    if (!bloom) return;
    bloom.strength = 0.18 + 0.7 * n;           // a hint of glare by day, a proper glow at night
    bloom.threshold = 0.92 - 0.3 * n;          // at night more of the lit things glow
    bloom.radius = 0.5 + 0.2 * n;
  }
  function resize() {
    if (!composer) return;
    renderer.getSize(size);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(size.x, size.y);
  }
  addEventListener('resize', () => setTimeout(resize, 0));
  onGraphicsChange(build);
  build();

  return {
    render() { if (composer) { if (composer.renderer.getPixelRatio() !== composer._pixelRatio) resize(); composer.render(); } else renderer.render(scene, camera); },
    setNight,
    get on() { return !!composer; },
  };
}
