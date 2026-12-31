import { z } from "./validation";

const pages = [
  "start",
  "suche",
  "az",
  "karte",
  "orte",
  "behoerden",
  "hilfe",
  "konto",
  "privat",
  "unternehmen",
  "impressum",
  "datenschutz",
  "barrierefreiheit",
] as const;
export type Page = (typeof pages)[number];
const optionalId = z
  .string()
  .regex(/^\d{1,20}$/)
  .optional()
  .catch(undefined);
export const schema = z.object({
  publicPath: z.string().max(300).optional().catch(undefined),
  area: z.string().max(20).optional().catch(""),
  office: optionalId,
  topic: optionalId,
  service: optionalId,
  page: z.enum(pages).optional().catch(undefined),
  lang: z.literal("en").optional().catch(undefined),
  letter: z
    .string()
    .regex(/^[A-Z]$/)
    .optional()
    .catch(undefined),
  offset: z
    .string()
    .regex(/^[1-9]\d{0,5}$/)
    .optional()
    .catch(undefined),
  ref: z.string().uuid().optional().catch(undefined),
});
export type Params = z.infer<typeof schema>;
export const parseSearch = (values: Record<string, unknown>) => schema.parse(values);
