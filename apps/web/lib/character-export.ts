/**
 * Saves a player's character as a PNG: front on, transparent, trimmed to the
 * character (suggestion #300). Drawn in the visitor's browser from the same
 * model the viewer shows, so nothing is rendered or stored on the server.
 */
import { frameCharacter } from "@/lib/character-framing";
import { loadCharacterScene } from "@/lib/character-scene";

/** Longest side of the saved image, in px. */
export const EXPORT_LONG_SIDE = 2048;

/** Empty space kept around the character, as a fraction of its longest side. */
const EXPORT_MARGIN = 0.04;

/** Base frame of the measuring pass, in px. */
const PROBE = { w: 400, h: 600 };

export type Rect = { x: number; y: number; w: number; h: number };

/** The smallest rectangle holding every non-transparent pixel, or null if there is none. */
export function opaqueBounds(rgba: ArrayLike<number>, width: number, height: number): Rect | null {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] === 0) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  return right < 0 ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

/**
 * How far to enlarge the measuring frame, and which part of the enlarged frame
 * to draw, so `figure` fills an image `longSide` px on its longest side.
 */
export function exportCrop(figure: Rect, longSide: number): { scale: number; crop: Rect } {
  const pad = Math.max(figure.w, figure.h) * EXPORT_MARGIN;
  const w = figure.w + pad * 2;
  const h = figure.h + pad * 2;
  const scale = longSide / Math.max(w, h);
  return {
    scale,
    crop: {
      x: (figure.x - pad) * scale,
      y: (figure.y - pad) * scale,
      w: Math.round(w * scale),
      h: Math.round(h * scale),
    },
  };
}

/** `Iron Bob` -> `Iron_Bob-character.png`. */
export function characterFileName(playerName: string | null | undefined): string {
  const name = (playerName ?? "").replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "");
  return name ? `${name}-character.png` : "character.png";
}

/** Rejects when the model cannot be loaded or drawn. */
export async function renderCharacterPng(src: string, petSrc?: string | null): Promise<Blob> {
  const character = await loadCharacterScene(src, petSrc);
  if (!character) throw new Error("The character model could not be loaded");
  const { THREE, scene, root, dispose } = character;

  let renderer: InstanceType<typeof THREE.WebGLRenderer> | null = null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);

    const box = new THREE.Box3().setFromObject(root);
    const framing = frameCharacter(box, PROBE.w / PROBE.h, 0, false);
    const w = Math.round(PROBE.w * framing.growX);
    const h = Math.round(PROBE.h * framing.growY);
    root.position.y = -framing.lookAtY;
    const camera = new THREE.PerspectiveCamera(framing.fov, w / h, 0.1, 5000);
    camera.position.set(0, 0, framing.distance);
    camera.lookAt(0, 0, 0);

    // Once small, to find where the character actually is in the frame.
    renderer.setSize(w, h, false);
    renderer.render(scene, camera);
    const probe = document.createElement("canvas");
    probe.width = w;
    probe.height = h;
    const ctx = probe.getContext("2d");
    if (!ctx) throw new Error("No 2D canvas");
    ctx.drawImage(renderer.domElement, 0, 0);
    const figure = opaqueBounds(ctx.getImageData(0, 0, w, h).data, w, h);
    if (!figure) throw new Error("The character model drew nothing");

    // Then only that part, at full size: every pixel is drawn, not enlarged.
    const longSide = Math.min(EXPORT_LONG_SIDE, renderer.capabilities.maxTextureSize);
    const { scale, crop } = exportCrop(figure, longSide);
    camera.setViewOffset(w * scale, h * scale, crop.x, crop.y, crop.w, crop.h);
    renderer.setSize(crop.w, crop.h, false);
    renderer.render(scene, camera);

    // toBlob copies the canvas before it returns, so no preserved buffer is needed.
    const canvas = renderer.domElement;
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the image"))),
        "image/png",
      ),
    );
  } finally {
    dispose();
    renderer?.dispose();
    // Browsers allow only a handful of live WebGL contexts; hand this one back now.
    renderer?.forceContextLoss();
  }
}
