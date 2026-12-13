import * as THREE from 'three';

/**
 * Frees everything a scene holds on the GPU: geometries, materials and every texture
 * they use. `renderer.dispose()` alone does not do this.
 */
export function disposeScene(scene: THREE.Scene) {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    const materials = Array.isArray(material) ? material : material ? [material] : [];
    for (const mat of materials) {
      for (const value of Object.values(mat)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      mat.dispose();
    }
  });
}

/**
 * Calls `onResize` whenever the container's own size changes (not just the window's),
 * skipping zero sizes while the container is hidden or not laid out yet.
 */
export function observeSize(container: HTMLElement, onResize: () => void): ResizeObserver | null {
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', onResize);
    return null;
  }
  const ro = new ResizeObserver(() => {
    if (container.clientWidth > 0 && container.clientHeight > 0) onResize();
  });
  ro.observe(container);
  return ro;
}

export function stopObserving(ro: ResizeObserver | null, onResize: () => void) {
  if (ro) ro.disconnect();
  else window.removeEventListener('resize', onResize);
}

/** Width / height, or 1 while the container has no size yet (avoids NaN projection matrices). */
export function aspectOf(container: HTMLElement) {
  const w = container.clientWidth;
  const h = container.clientHeight;
  return w > 0 && h > 0 ? w / h : 1;
}

/**
 * The light values in these effects were tuned for three.js's old "legacy" lighting.
 * Since r155 lights are physically based: intensities are no longer multiplied by π
 * and point lights fall off with distance squared, which left the cards flat and dark.
 * This converts a legacy-tuned point light to the same look under the current model.
 */
export function legacyPointLight(color: THREE.ColorRepresentation, intensity: number, distance: number) {
  const light = new THREE.PointLight(color, intensity * Math.PI, distance, 0);
  return light;
}

/** Same conversion for ambient light. */
export function legacyAmbientLight(color: THREE.ColorRepresentation, intensity: number) {
  return new THREE.AmbientLight(color, intensity * Math.PI);
}

/** Loads an image texture with the sRGB colour space, so colours are not washed out. */
export function loadColorTexture(url: string) {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
