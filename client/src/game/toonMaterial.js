import * as THREE from 'three';

let cachedGradient = null;

// Crisp 3-step cel-shading gradient for 2D anime look (zero post-processing cost)
export function getToonGradient() {
  if (cachedGradient) return cachedGradient;

  const colors = new Uint8Array([
    115, 115, 115, 255, // Deep shadow band
    195, 195, 195, 255, // Midtone band
    255, 255, 255, 255, // Lit highlight band
  ]);

  const texture = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  cachedGradient = texture;
  return texture;
}

export const ANIME_OUTLINE_COLOR = '#1e293b';
