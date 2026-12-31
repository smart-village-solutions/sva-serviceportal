import { createHash } from "node:crypto";
import { crc32, inflateSync } from "node:zlib";

export function digest(data: Buffer | string) {
  return createHash("sha256").update(data).digest("hex");
}

function readChunk(data: Buffer, pos: number) {
  if (pos + 12 > data.length) return;
  const length = data.readUInt32BE(pos);
  const end = pos + 8 + length;
  if (end + 4 > data.length || crc32(data.subarray(pos + 4, end)) !== data.readUInt32BE(end))
    return;
  const kind = data.toString("ascii", pos + 4, pos + 8);
  const body = data.subarray(pos + 8, end);
  return { kind, body, end };
}
function png(data: Buffer) {
  if (data.length > 5 * 1024 * 1024 || data.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a")
    return false;
  const header = readChunk(data, 8);
  if (header?.kind !== "IHDR") return false;
  const size = imageSize(header.body);
  if (!size) return false;
  const compressed: Buffer[] = [];
  for (let pos = header.end + 4; pos < data.length; ) {
    const chunk = readChunk(data, pos);
    if (!chunk || chunk.kind === "IHDR") return false;
    const { kind, body, end } = chunk;
    if (kind === "IDAT") compressed.push(body);
    if (kind === "IEND")
      return (
        end + 4 === data.length &&
        body.length === 0 &&
        inflateSync(Buffer.concat(compressed), { maxOutputLength: size }).length === size
      );
    pos = end + 4;
  }
  return false;
}

export function images(
  input: Partial<Record<"hero" | "logo" | "crest", string>>,
  files: Record<string, string>,
) {
  const media = new Map<string, Buffer>();
  const resolved = { ...input };
  const used = new Set<string>();
  for (const role of ["hero", "logo", "crest"] as const) {
    const name = input[role];
    if (!name) continue;
    const data = Buffer.from(files[name] ?? "", "base64");
    try {
      if (!png(data)) throw new Error("Ungültiges PNG");
    } catch {
      throw new Error(`Ungültiges oder fehlendes PNG für ${role}`);
    }
    const path = `/portal-assets/${digest(data)}/${name}`;
    media.set(path, data);
    used.add(name);
    resolved[role] = path;
  }
  if (Object.keys(files).some((name) => !used.has(name)))
    throw new Error("Nicht zugeordnetes Medium");
  return { media, resolved };
}

function imageSize(body: Buffer) {
  if (body.length !== 13 || body[8] !== 8 || body[10] || body[11] || body[12]) return 0;
  const width = body.readUInt32BE(0),
    height = body.readUInt32BE(4);
  let channels = 0;
  if (body[9] === 2) channels = 3;
  else if (body[9] === 6) channels = 4;
  if (!channels || !width || !height || width * height > 12_000_000) return 0;
  return (width * channels + 1) * height;
}
