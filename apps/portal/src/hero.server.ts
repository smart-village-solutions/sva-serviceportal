import sharp from "sharp";
import { heroSource, heroWidths } from "./hero";

const variants = new WeakMap<Buffer, Map<number, Promise<Buffer>>>();

function render(original: Buffer, width: number) {
  let sizes = variants.get(original);
  if (!sizes) {
    sizes = new Map();
    variants.set(original, sizes);
  }
  let pending = sizes.get(width);
  if (!pending) {
    pending = sharp(original, { limitInputPixels: 12_000_000 })
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer()
      .then((data) => (data.length < original.length ? data : original))
      .catch(() => original);
    sizes.set(width, pending);
  }
  return pending;
}

export async function imageResponse(
  path: string,
  hero: string,
  media: (path: string) => Buffer | undefined,
) {
  const width = hero && heroWidths.find((size) => heroSource(hero, size) === path);
  const original = media(width ? hero : path);
  if (!original) return new Response(null, { status: 404 });
  const data = width ? await render(original, width) : original;
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": data === original ? "image/png" : "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
