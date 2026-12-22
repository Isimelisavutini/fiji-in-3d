/* The Market Point buildings' shared colours. */
import * as THREE from '../../../../../../../../../../city/shared/three.js';
const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
export const paints = () => ({
  cream: std('#cfc5b4'), pale: std('#ddd6c8'), fin: std('#b9b0a0'), shade: std('#5a554d'), dark: std('#1e1c1b', 1), black: std('#2a2726', 0.8), canopy: std('#7a746a', 0.8), brown: std('#5b3429', 0.8), iron: std('#8d8478', 0.7), glass: std('#25343c', 0.25, { metalness: 0.2 }),
  shutter: std('#7f95a3', 0.7), gate: std('#4a6b8c', 0.75), band: std('#c9a866'), white: std('#e4e1d8'), rail: std('#2f6b4c', 0.7), red: std('#b8322a', 0.75), yellow: std('#e6b32c', 0.75), stock: std('#a07a58'), roof: std('#a2988a', 0.75), lit: std('#f3e7c6', 0.6, { emissive: '#ffdf9e', emissiveIntensity: 0.12 }),
});
