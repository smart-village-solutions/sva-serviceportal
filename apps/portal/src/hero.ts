export const heroWidths = [480, 800, 1120, 1792] as const;

export function heroSource(path: string, width: number) {
  return path.replace(/\.png$/, `-${width}.webp`);
}
