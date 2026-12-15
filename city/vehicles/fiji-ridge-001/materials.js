/*
  Fiji Ridge 001: the paint, trim, glass, interior, LED and tyre materials from the user's page.
  One change: the glass has no "transmission", because in the game that would draw the whole city
  a second time every frame; it keeps the same tint and see-through opacity.
*/
import * as THREE from '../../shared/three.js';
import { createMasiPatternCanvas, createPlateTexture, createWoodGrainTexture, createQuiltedLeatherTexture, createInfotainmentTexture, createTireSidewallTextures, createTireTreadTextures } from './textures.js';

export function createMaterials({ clusterTex }) {
  const sideMasiTex = new THREE.CanvasTexture(createMasiPatternCanvas(1024, 1024, 'side'));
  sideMasiTex.colorSpace = THREE.SRGBColorSpace;
  sideMasiTex.anisotropy = 8;

  const grilleMasiTex = new THREE.CanvasTexture(createMasiPatternCanvas(1024, 1024, 'grille'));
  grilleMasiTex.colorSpace = THREE.SRGBColorSpace;
  grilleMasiTex.anisotropy = 8;

  const tealPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a5c72,
    metalness: 0.52,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35
  });

  const tealSideMasiMat = new THREE.MeshPhysicalMaterial({
    map: sideMasiTex,
    metalness: 0.48,
    roughness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.3
  });

  const tealGrilleMasiMat = new THREE.MeshPhysicalMaterial({
    map: grilleMasiTex,
    metalness: 0.45,
    roughness: 0.28,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12
  });

  const matteBlackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x191d21,
    metalness: 0.15,
    roughness: 0.82
  });

  const satinBlackMetalMat = new THREE.MeshStandardMaterial({
    color: 0x14181c,
    metalness: 0.65,
    roughness: 0.38
  });

  const glossBlackPillarMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0e11,
    metalness: 0.35,
    roughness: 0.12,
    clearcoat: 1.0
  });

  const silverSkidMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b0,
    metalness: 0.82,
    roughness: 0.28
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d1b22,
    metalness: 0.08,
    roughness: 0.05,
    transmission: 0.72,
    transparent: true,
    opacity: 0.42,
    ior: 1.5,
    reflectivity: 0.95
  });

  // Bespoke Luxury Interior Materials (Wooden Brown, Black & Gold Only)
  const woodBrownTex = createWoodGrainTexture();
  const woodBrownMat = new THREE.MeshPhysicalMaterial({
    map: woodBrownTex,
    color: 0x8c4f24,
    metalness: 0.06,
    roughness: 0.22,
    clearcoat: 0.92,
    clearcoatRoughness: 0.10
  });

  const darkWalnutMat = new THREE.MeshPhysicalMaterial({
    map: woodBrownTex,
    color: 0x5c3012,
    metalness: 0.06,
    roughness: 0.28,
    clearcoat: 0.80,
    clearcoatRoughness: 0.15
  });

  const luxuryBlackLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x111214,
    metalness: 0.06,
    roughness: 0.65
  });

  const quiltedTex = createQuiltedLeatherTexture();
  const quiltedLeatherMat = new THREE.MeshStandardMaterial({
    map: quiltedTex.map,
    bumpMap: quiltedTex.bumpMap,
    bumpScale: 0.015,
    color: 0x18191b,
    metalness: 0.08,
    roughness: 0.58
  });

  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.20
  });

  const interiorLedMat = new THREE.MeshStandardMaterial({
    color: 0xffdf80,
    emissive: 0xffc845,
    emissiveIntensity: 1.55,
    roughness: 0.18
  });

  const clusterScreenMat = new THREE.MeshStandardMaterial({
    map: clusterTex,
    emissive: 0xd4a532,
    emissiveMap: clusterTex,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.08
  });

  const infoTex = createInfotainmentTexture();
  const infoScreenMat = new THREE.MeshStandardMaterial({
    map: infoTex,
    emissive: 0xd4a532,
    emissiveMap: infoTex,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.08
  });

  const underglowLedMats = [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 2.8,
    roughness: 0.15
  }));

  const ledBarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff8ff,
    emissiveIntensity: 3.2,
    roughness: 0.12
  });

  const hexCyanLedMat = new THREE.MeshStandardMaterial({
    color: 0x99f6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 3.4,
    roughness: 0.15
  });

  const roofLedEmitterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xebfaff,
    emissiveIntensity: 3.6,
    roughness: 0.12
  });

  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xffb732,
    emissive: 0xff8c00,
    emissiveIntensity: 2.6,
    roughness: 0.18
  });

  const tailRedLedMat = new THREE.MeshStandardMaterial({
    color: 0xff3b3b,
    emissive: 0xe11d48,
    emissiveIntensity: 2.8,
    roughness: 0.15
  });

  const campFloodLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    emissive: 0xffefc7,
    emissiveIntensity: 1.6,
    roughness: 0.15
  });

  const plateMat = new THREE.MeshStandardMaterial({
    map: createPlateTexture(),
    roughness: 0.35,
    metalness: 0.2
  });

  const tireSidewallTex = createTireSidewallTextures();
  const tireTreadTex = createTireTreadTextures();

  const rubberTireMat = new THREE.MeshStandardMaterial({
    color: 0x191c20,
    metalness: 0.04,
    roughness: 0.86
  });

  const tireSidewallMat = new THREE.MeshStandardMaterial({
    map: tireSidewallTex.map,
    bumpMap: tireSidewallTex.bumpMap,
    bumpScale: 0.018,
    metalness: 0.05,
    roughness: 0.84
  });

  const tireTreadMat = new THREE.MeshStandardMaterial({
    map: tireTreadTex.map,
    bumpMap: tireTreadTex.bumpMap,
    bumpScale: 0.032,
    metalness: 0.04,
    roughness: 0.90
  });

  const gunmetalRimMat = new THREE.MeshStandardMaterial({
    color: 0x3f474f,
    metalness: 0.86,
    roughness: 0.26
  });

  const machinedRimMat = new THREE.MeshStandardMaterial({
    color: 0x8f9ba6,
    metalness: 0.92,
    roughness: 0.20
  });

  const caliperMat = new THREE.MeshPhysicalMaterial({
    color: 0x0891b2,
    metalness: 0.65,
    roughness: 0.25,
    clearcoat: 0.9
  });


  return { sideMasiTex, grilleMasiTex, tealPaintMat, tealSideMasiMat, tealGrilleMasiMat, matteBlackTrimMat, satinBlackMetalMat, glossBlackPillarMat, silverSkidMat, glassMat, woodBrownTex, woodBrownMat, darkWalnutMat, luxuryBlackLeatherMat, quiltedTex, quiltedLeatherMat, brushedGoldMat, interiorLedMat, clusterScreenMat, infoTex, infoScreenMat, underglowLedMats, ledBarMat, hexCyanLedMat, roofLedEmitterMat, amberLedMat, tailRedLedMat, campFloodLedMat, plateMat, tireSidewallTex, tireTreadTex, rubberTireMat, tireSidewallMat, tireTreadMat, gunmetalRimMat, machinedRimMat, caliperMat };
}
