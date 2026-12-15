/*
  Fiji Ridge 001: The sculpted lower body, domed bonnet, masi side panels, decals, charge flap and flush handles.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';
import { createEvFlapTexture, createSideDecalTexture } from './textures.js';
import { createRoundedBox } from './shapes.js';

export function addBody(k) {
  const { chassisGroup, glossBlackPillarMat, tealPaintMat, tealSideMasiMat } = k;

  // --- 5.1 Lower Sculpted Aerodynamic Body, Hood & Fijian Masi Side Panels ---
  const bodyGroup = new THREE.Group();
  chassisGroup.add(bodyGroup);

  const hullGeo = new THREE.BoxGeometry(4.36, 0.74, 1.92, 36, 8, 20);
  const hPos = hullGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);

    // Hollow out interior cabin tub so hull never clips into seats or console
    if (y > 0.15 && x > -0.84 && x < 1.78 && Math.abs(z) < 0.78) {
      y = -0.24;
    }

    // Smoothly taper and curve front prow (x < -1.35) for high-speed airflow
    if (x < -1.35) {
      const t = THREE.MathUtils.clamp((-1.35 - x) / (2.18 - 1.35), 0, 1);
      const zn = Math.abs(z) / 0.96;
      const yn = (y + 0.37) / 0.74;
      x = x - 0.06 * t + Math.pow(zn, 2.1) * 0.24 * t + yn * 0.07 * t;
      z *= 1.0 - 0.045 * t * t;
      if (y > 0) y -= Math.pow(zn, 2.5) * 0.04 * t;
    }

    // Smoothly curve and taper rear cargo tail (x > 1.35)
    if (x > 1.35) {
      const t = THREE.MathUtils.clamp((x - 1.35) / (2.18 - 1.35), 0, 1);
      const zn = Math.abs(z) / 0.96;
      const yn = (y + 0.37) / 0.74;
      x = x - Math.pow(zn, 2.1) * 0.22 * t - yn * 0.09 * t;
      z *= 1.0 - 0.055 * t * t;
      if (y > 0) y -= Math.pow(zn, 2.4) * 0.035 * t;
    }

    hPos.setXYZ(i, x, y, z);
  }
  hullGeo.computeVertexNormals();
  const lowerHull = new THREE.Mesh(hullGeo, tealPaintMat);
  lowerHull.position.set(0.0, 0.98, 0);
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  bodyGroup.add(lowerHull);

  // Sculpted Sloping Aerodynamic Hood with Domed Center Crown
  const hoodGeo = new THREE.BoxGeometry(1.36, 0.12, 1.84, 24, 4, 18);
  const hdPos = hoodGeo.attributes.position;
  for (let i = 0; i < hdPos.count; i++) {
    let x = hdPos.getX(i);
    let y = hdPos.getY(i);
    const z = hdPos.getZ(i);
    const tx = (x + 0.68) / 1.36;
    const zn = Math.abs(z) / 0.92;
    y += tx * 0.085 + Math.cos(zn * Math.PI * 0.5) * 0.045 - Math.pow(zn, 2.2) * 0.03;
    if (tx < 0.35) {
      const frontT = (0.35 - tx) / 0.35;
      x += Math.pow(zn, 2.0) * 0.16 * frontT;
      y -= frontT * frontT * 0.045;
    }
    hdPos.setXYZ(i, x, y, z);
  }
  hoodGeo.computeVertexNormals();
  const aeroHood = new THREE.Mesh(hoodGeo, tealPaintMat);
  aeroHood.position.set(-1.50, 1.32, 0);
  aeroHood.castShadow = true;
  aeroHood.receiveShadow = true;
  bodyGroup.add(aeroHood);

  // Side Masi Livery Door Panels, ELECTRIC & FIJI RIDGE Decals, EV Flap & Flush Handles
  const metaDecalMat = new THREE.MeshBasicMaterial({ map: createSideDecalTexture('ELECTRIC', true), transparent: true });
  const ridgeDecalMat = new THREE.MeshBasicMaterial({ map: createSideDecalTexture('FIJI RIDGE', false), transparent: true });
  const evFlapMat = new THREE.MeshStandardMaterial({ map: createEvFlapTexture(), metalness: 0.45, roughness: 0.26 });

  [1, -1].forEach(side => {
    const sidePanel = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 0.66), tealSideMasiMat);
    sidePanel.position.set(0.06, 0.99, side * 0.964);
    if (side === -1) sidePanel.rotation.y = Math.PI;
    bodyGroup.add(sidePanel);

    const metaBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), metaDecalMat);
    metaBadge.position.set(-0.28, 1.18, side * 0.969);
    if (side === -1) metaBadge.rotation.y = Math.PI;
    bodyGroup.add(metaBadge);

    const ridgeBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.115), ridgeDecalMat);
    ridgeBadge.position.set(0.74, 0.80, side * 0.969);
    if (side === -1) ridgeBadge.rotation.y = Math.PI;
    bodyGroup.add(ridgeBadge);

    [-0.08, 0.72].forEach(hx => {
      const handle = new THREE.Mesh(createRoundedBox(0.16, 0.032, 0.025, 0.008, 2), glossBlackPillarMat);
      handle.position.set(hx, 1.16, side * 0.97);
      bodyGroup.add(handle);
    });
  });

  const evFlap = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.22), evFlapMat);
  evFlap.position.set(-0.84, 1.13, 0.968);
  bodyGroup.add(evFlap);

  return { bodyGroup };
}
