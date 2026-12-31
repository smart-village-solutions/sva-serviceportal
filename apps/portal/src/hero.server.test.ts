import { readFileSync } from "node:fs";
import sharp from "sharp";
import { expect, test } from "vitest";
import { heroSource } from "./hero";
import { imageResponse } from "./hero.server";

const path = "/portal-assets/test/photo.png";
const original = readFileSync(new URL("../sample/havel.png", import.meta.url));
const media = (key: string) => (key === path ? original : undefined);
test("Titelbild liefert kleinere WebP-Größen und erhält das Original", async () => {
  for (const width of [480, 1120]) {
    const response = await imageResponse(heroSource(path, width), path, media);
    expect(response.headers.get("content-type")).toBe("image/webp");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.length).toBeLessThan(original.length);
    expect((await sharp(bytes).metadata()).width).toBe(width);
  }
  const png = await imageResponse(path, path, media);
  expect(png.headers.get("content-type")).toBe("image/png");
  expect(Buffer.from(await png.arrayBuffer()).equals(original)).toBe(true);
});
test("Nur das aktive Titelbild und die vorgesehenen Breiten sind abrufbar", async () => {
  const variant = heroSource(path, 480);
  expect((await imageResponse(variant, path, () => undefined)).status).toBe(404);
  expect((await imageResponse(variant, "", media)).status).toBe(404);
  expect((await imageResponse(heroSource(path, 9999), path, media)).status).toBe(404);
});
