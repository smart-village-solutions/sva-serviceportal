import { createHash } from "node:crypto";
import { crc32, inflateSync } from "node:zlib";

export function digest(data: Buffer | string) {
  return createHash("sha256").update(data).digest("hex");
}

function readChunk(data: Buffer, pos: number) {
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
  let size = 0;
  const compressed: Buffer[] = [];
  for (let pos = 8; pos + 12 <= data.length; ) {
    const chunk = readChunk(data, pos);
    if (!chunk) return false;
    const { kind, body, end } = chunk;
    const length = body.length;
    if (pos === 8 && kind !== "IHDR") return false;
    if (kind === "IHDR") {
      size = imageSize(body, pos, length);
      if (!size) return false;
    }
    if (kind === "IDAT") compressed.push(body);
    if (kind === "IEND")
      return (
        end + 4 === data.length &&
        length === 0 &&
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
      if (!png(data)) throw Error();
    } catch {
      throw Error(`Ungültiges oder fehlendes PNG für ${role}`);
    }
    const path = `/portal-assets/${digest(data)}/${name}`;
    media.set(path, data);
    used.add(name);
    resolved[role] = path;
  }
  if (Object.keys(files).some((name) => !used.has(name))) throw Error("Nicht zugeordnetes Medium");
  return { media, resolved };
}

function imageSize(body: Buffer, pos: number, length: number) {
  if (pos !== 8 || length !== 13 || body[8] !== 8 || body[10] || body[11] || body[12]) return 0;
  const width = body.readUInt32BE(0),
    height = body.readUInt32BE(4);
  const channels = body[9] === 2 ? 3 : body[9] === 6 ? 4 : 0;
  if (!channels || !width || !height || width * height > 12_000_000) return 0;
  return (width * channels + 1) * height;
}
