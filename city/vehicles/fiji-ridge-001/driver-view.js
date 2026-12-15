/*
  Fiji Ridge 001: the driver's seat view (the page's "Driver POV": the cluster, windscreen HUD and
  steering wheel in front of you, the road through the windscreen).

  The city's own camera and map controls are left alone: just for drawing each frame the camera
  sits in the driver's seat, then goes straight back, so turning the view off returns to the map
  exactly as it was.
*/
import * as THREE from '../../shared/three.js';

export function createDriverView(city, ridge) {
  const { scene, camera } = city;
  const eyeW = new THREE.Vector3(), lookW = new THREE.Vector3();
  const saved = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 50, near: 0.5 };
  let on = false, swapped = false;

  const before = scene.onBeforeRender, after = scene.onAfterRender;
  scene.onBeforeRender = function (renderer, sc, cam, target) {
    before.call(this, renderer, sc, cam, target);
    if (!on || cam !== camera || target) return;
    saved.pos.copy(camera.position); saved.quat.copy(camera.quaternion); saved.fov = camera.fov; saved.near = camera.near;
    ridge.eye.getWorldPosition(eyeW); ridge.look.getWorldPosition(lookW);
    camera.position.copy(eyeW); camera.lookAt(lookW);
    camera.fov = 62; camera.near = 0.05; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    swapped = true;
  };
  scene.onAfterRender = function (renderer, sc, cam, target) {
    after.call(this, renderer, sc, cam, target);
    if (!swapped) return;
    camera.position.copy(saved.pos); camera.quaternion.copy(saved.quat);
    camera.fov = saved.fov; camera.near = saved.near; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    swapped = false;
  };

  return {
    get on() { return on; },
    set(next) { on = next; ridge.setCabin(on); return on; },
    toggle() { return this.set(!on); },
    dispose() { on = false; ridge.setCabin(false); scene.onBeforeRender = before; scene.onAfterRender = after; },
  };
}
