/*
  Fiji Ridge 001: what the page's buttons and render loop did, run by the game's driving instead of
  the page's pretend drive.

    lights    the page's three LED modes (Auto, Trail MAX, Full + Rock), with its own numbers for the
              "Golden Hour" look (the city has no night yet). Brake lights glow brighter when slowing.
    lift      air suspension: Trail ride height, or Crawl +14 cm.
    motion    wheels roll with the real speed and the front ones steer, the steering wheel turns with
              them, the body bobs a little with speed, the cluster and windscreen HUD show the speed.
    sound     the page's electric motor hum (its pitch follows the speed). Off until turned on.

  The car's real lamps (spot and point lights) are only switched on when a mode needs them, and the
  cabin lights only in the driver's seat view: every lamp in the scene costs the whole city.
*/
import * as THREE from '../../shared/three.js';
import { createMotorSound } from './sound.js';

const GOLDEN_HOUR = { ledIntensity: 2.6, spotIntensity: 0 };       // the page's daytime look
const LED_LABELS = ['LEDs: Auto', 'LEDs: Trail MAX', 'LEDs: Full + Rock'];

export function createRidge(k, screens) {
  const {
    chassisGroup, contactShadow, steeringGroup, wheelPivots, interiorLight, interiorFootLight, rockPointLights,
    leftHeadSpot, rightHeadSpot, roofSpotLight, beamConeMat, campFloodLights,
    ledBarMat, hexCyanLedMat, roofLedEmitterMat, amberLedMat, tailRedLedMat, campFloodLedMat, underglowLedMats, interiorLedMat
  } = k;

  // the see-through headlight beams are only in the car while they show (they reach 9 m out and down)
  const beams = [];
  k.vehicleRoot.traverse(o => { if (o.isMesh && o.material === beamConeMat) beams.push({ mesh: o, parent: o.parent }); });
  for (const b of beams) b.parent.remove(b.mesh);
  const lamps = [leftHeadSpot, rightHeadSpot, roofSpotLight, ...rockPointLights, ...campFloodLights];

  // where the driver's eyes are (the page's "Driver POV" camera, riding with the body)
  const eye = new THREE.Object3D(), look = new THREE.Object3D();
  // (on the right: the cabin is mirrored for right-hand drive, so the page's +z seat is now at -z)
  eye.position.set(0.18, 1.76 - 0.14, -0.42); look.position.set(-0.62, 1.54 - 0.14, -0.25);
  chassisGroup.add(eye, look);

  const sound = createMotorSound();
  let ledMode = 0, isLifted = false, braking = false, cabin = false;
  let elapsed = 0, currentRideY = 0.14, wheelAngle = 0.14, lastDash = -1, lastDriving = null;
  const rgbColor = new THREE.Color();

  /* the page's updateBeamVisuals, at Golden Hour */
  function updateBeamVisuals() {
    const s = GOLDEN_HOUR;
    const maxBeams = ledMode >= 1;
    const fullPackage = ledMode === 2;
    const ledMult = ledMode === 2 ? 1.45 : (ledMode === 1 ? 1.25 : 1.0);
    ledBarMat.emissiveIntensity = s.ledIntensity * ledMult;
    hexCyanLedMat.emissiveIntensity = s.ledIntensity * 1.1 * ledMult;
    roofLedEmitterMat.emissiveIntensity = maxBeams ? 4.8 : 0.8;
    amberLedMat.emissiveIntensity = maxBeams ? 3.4 : 2.2;
    tailRedLedMat.emissiveIntensity = (maxBeams ? 3.8 : 2.5) * (braking ? 1.9 : 1);
    campFloodLedMat.emissiveIntensity = fullPackage ? 3.6 : 0.35;
    const spotPower = ledMode >= 1 ? Math.max(s.spotIntensity, 48) : s.spotIntensity;
    leftHeadSpot.intensity = spotPower;
    rightHeadSpot.intensity = spotPower;
    roofSpotLight.intensity = maxBeams ? Math.max(spotPower * 1.15, 42) : 0;
    beamConeMat.opacity = ledMode >= 1 ? 0.09 : 0.0;
    campFloodLights.forEach(cl => { cl.intensity = fullPackage ? 3.2 : 0.0; });
    rockPointLights.forEach(rl => { rl.intensity = fullPackage ? 3.4 : 0.0; });
    underglowLedMats.forEach(m => { m.emissiveIntensity = fullPackage ? 3.2 : 0.15; });
    interiorLedMat.emissiveIntensity = 1.55;
    interiorLight.intensity = 1.45;
    interiorFootLight.intensity = 0.85;

    for (const l of lamps) l.visible = l.intensity > 0;
    interiorLight.visible = interiorFootLight.visible = cabin;
    for (const b of beams) { if (beamConeMat.opacity > 0) b.parent.add(b.mesh); else b.parent.remove(b.mesh); }
  }
  updateBeamVisuals();

  /* one frame of driving: speed in m/s (minus when reversing), wheel = front wheel angle (plus = right) */
  function update({ dt, speed = 0, wheel = null, slowing = false }) {
    elapsed += dt;
    const kmh = Math.abs(speed) * 3.6, driving = kmh > 0.5;
    if (slowing !== braking) { braking = slowing; updateBeamVisuals(); }

    const targetRideY = isLifted ? 0.28 : 0.14;
    currentRideY = THREE.MathUtils.lerp(currentRideY, targetRideY, Math.min(1, dt * 5.0));

    const roundedSpd = Math.round(kmh);
    if (cabin && (roundedSpd !== lastDash || driving !== lastDriving)) {
      lastDash = roundedSpd; lastDriving = driving;
      screens.updateDigitalClusterCanvas(kmh, driving, '+340W');
      screens.updateWindshieldHudCanvas(kmh, driving);
    }

    // wheels roll by the real distance (radius 0.46 m); front wheels and the steering wheel turn together
    if (wheel !== null) wheelAngle = THREE.MathUtils.lerp(wheelAngle, -wheel, Math.min(1, dt * 8));
    else if (driving) wheelAngle = THREE.MathUtils.lerp(wheelAngle, 0, dt * 4.0);
    const spin = speed * dt / 0.46;
    wheelPivots.forEach(wp => {
      wp.wheel.rotation.z += wp.isLeft ? spin : -spin;
      if (wp.isFront) wp.pivot.rotation.y = wheelAngle;
    });
    steeringGroup.rotation.z = -wheelAngle * (0.22 / 0.06);  // the page turned it 0.22 for 0.06 at the wheels (minus: mirrored cabin)

    const speedFactor = Math.min(1.5, kmh / 54);
    if (driving) {
      chassisGroup.position.y = currentRideY + Math.sin(elapsed * 9.0) * 0.018 * speedFactor;
      chassisGroup.rotation.z = Math.sin(elapsed * 6.5) * 0.008 * speedFactor;
      chassisGroup.rotation.x = Math.cos(elapsed * 5.2) * 0.009 * speedFactor;
    } else {
      chassisGroup.position.y = currentRideY + Math.sin(elapsed * 1.6) * 0.003;
      chassisGroup.rotation.z = THREE.MathUtils.lerp(chassisGroup.rotation.z, 0, dt * 4.0);
      chassisGroup.rotation.x = THREE.MathUtils.lerp(chassisGroup.rotation.x, 0, dt * 4.0);
    }

    contactShadow.material.opacity = isLifted ? 0.72 : 0.90;
    const shadowScale = isLifted ? 1.08 : 1.0;
    contactShadow.scale.set(shadowScale, shadowScale, 1);

    // Full + Rock while driving: the underglow runs through the colours (the page did this at night)
    const rgb = ledMode === 2 && driving;
    underglowLedMats.forEach((mat, idx) => {
      if (rgb) rgbColor.setHSL((elapsed * 0.28 + idx * 0.25) % 1.0, 0.95, 0.55);
      else rgbColor.setHex(0x67e8f9);
      mat.color.copy(rgbColor);
      if (rgb) mat.emissive.copy(rgbColor); else mat.emissive.setHex(0x22d3ee);
      if (rockPointLights[idx]) { if (rgb) rockPointLights[idx].color.copy(rgbColor); else rockPointLights[idx].color.setHex(0x38e4ff); }
    });

    sound.update(dt, kmh, driving);
  }

  return {
    update, eye, look,
    get ledLabel() { return LED_LABELS[ledMode]; },
    get lifted() { return isLifted; },
    get soundOn() { return sound.on; },
    cycleLights() { ledMode = (ledMode + 1) % 3; updateBeamVisuals(); return LED_LABELS[ledMode]; },
    toggleLift() { isLifted = !isLifted; return isLifted; },
    toggleSound() { return sound.toggle(); },
    setCabin(on) { cabin = on; lastDash = -1; updateBeamVisuals(); },
    dispose() { sound.stop(); },
  };
}
