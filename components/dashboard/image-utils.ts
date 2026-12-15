export const MAX_EVENT_PHOTOS = 6;
export const MAX_PHOTO_WIDTH = 1600;
export const WEBP_QUALITY = 0.8;

interface LoadedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function loadImage(file: File): Promise<LoadedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Fall through to the <img> path for formats createImageBitmap rejects (e.g. SVG in some browsers).
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const element = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Could not read ${file.name}.`));
      image.src = objectUrl;
    });
    return {
      source: element,
      width: element.naturalWidth,
      height: element.naturalHeight,
      release: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

/**
 * Browser-only: redraws the image onto an HTML5 canvas, downscales it to at most
 * `maxWidth` pixels wide and encodes it as WebP at `quality`.
 */
export async function compressImageToWebp(
  file: File,
  maxWidth: number = MAX_PHOTO_WIDTH,
  quality: number = WEBP_QUALITY,
): Promise<Blob> {
  const image = await loadImage(file);

  try {
    if (image.width < 1 || image.height < 1) {
      throw new Error(`${file.name} has no readable dimensions.`);
    }

    const scale = Math.min(1, maxWidth / image.width);
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Your browser could not create a canvas to compress images.");
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image.source, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", quality);
    });

    if (!blob) {
      throw new Error(`Could not convert ${file.name} to WebP.`);
    }

    return blob;
  } finally {
    image.release();
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
