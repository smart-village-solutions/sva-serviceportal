import { z } from "./validation";

export const preferences = z
  .object({
    size: z.enum(["100", "125", "150"]).default("100"),
    dark: z.boolean().optional(),
    contrast: z.boolean().optional(),
    links: z.boolean().default(false),
    motion: z.boolean().optional(),
  })
  .strict();
const id = z.string().regex(/^\d{1,20}$/);
const base = { id, name: z.string().trim().min(1).max(500) };
const item = z.discriminatedUnion("kind", [
  z.object({ ...base, kind: z.literal("service") }).strict(),
  z.object({ ...base, kind: z.literal("office"), area: id }).strict(),
]);
export type Bookmark = z.infer<typeof item>;
export const profileSchema = z
  .object({
    area: id.optional(),
    language: z.enum(["de", "en"]).optional(),
    display: preferences.optional(),
    items: z.array(item).max(100),
  })
  .strict()
  .refine((p) => new Set(p.items.map(bookmarkKey)).size === p.items.length);
export function bookmarkKey(b: Bookmark) {
  return `${b.kind}-${b.id}`;
}
export type Profile = z.infer<typeof profileSchema>;
export type Snapshot = { profile: Profile; version: string; binding: string; remaining: number };
