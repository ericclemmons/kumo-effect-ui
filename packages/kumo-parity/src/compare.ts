import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

export interface ImageDiff {
  width: number;
  height: number;
  diffPixels: number;
  /** Differing pixels / total pixels of the larger canvas, 0..1. */
  ratio: number;
  diffPng?: Buffer;
}

function pad(png: PNG, width: number, height: number): PNG {
  if (png.width === width && png.height === height) return png;
  const out = new PNG({ width, height });
  // Area outside the smaller image is magenta so a size change always counts as a diff.
  for (let i = 0; i < out.data.length; i += 4)
    out.data.set([255, 0, 255, 255], i);
  PNG.bitblt(png, out, 0, 0, png.width, png.height, 0, 0);
  return out;
}

/** Strict pixel diff: threshold 0, anti-aliased pixels count. */
export function diffImages(
  a: Buffer,
  b: Buffer,
  withDiffImage: boolean,
): ImageDiff {
  if (a.equals(b)) {
    const { width, height } = PNG.sync.read(a);
    return { width, height, diffPixels: 0, ratio: 0 };
  }
  const left = PNG.sync.read(a);
  const right = PNG.sync.read(b);
  const width = Math.max(left.width, right.width);
  const height = Math.max(left.height, right.height);
  const diff = new PNG({ width, height });
  const diffPixels = pixelmatch(
    pad(left, width, height).data,
    pad(right, width, height).data,
    diff.data,
    width,
    height,
    {
      threshold: 0,
      includeAA: true,
    },
  );
  return {
    width,
    height,
    diffPixels,
    ratio: diffPixels / (width * height),
    diffPng: withDiffImage && diffPixels > 0 ? PNG.sync.write(diff) : undefined,
  };
}
