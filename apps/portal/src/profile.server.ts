import { createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { type Profile, profileSchema } from "./preferences";

const changes = z
  .object({ version: z.union([z.literal(""), z.uuid()]), profile: profileSchema })
  .strict();
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
type Identity = {
  portal: string;
  issuer: string;
  subject: string;
  origin: string;
  binding: string;
  expires: number;
};
function status(code: number) {
  return new Response(null, { status: code, headers });
}

async function parse(request: Request, user: Identity) {
  const h = request.headers;
  const length = Number(h.get("content-length"));
  const origin = h.get("origin");
  if (
    h.get("x-portal-profile") !== user.binding ||
    !(origin === user.origin || (origin === "null" && h.get("sec-fetch-site") === "same-origin"))
  )
    return status(403);
  if (h.get("content-type") !== "application/json" || !(length > 0 && length <= 60000))
    return status(400);
  const parsed = changes.safeParse(await request.json().catch(() => null));
  return parsed.success ? parsed.data : status(400);
}
function persist(db: DatabaseSync, key: string, profile: Profile) {
  if (!profile.area && !profile.language && !profile.display && !profile.items.length) {
    db.prepare("DELETE FROM preferences WHERE owner=?").run(key);
    return "";
  }
  const version = randomUUID();
  db.prepare("INSERT OR REPLACE INTO preferences(owner,version,data) VALUES(?,?,?)").run(
    key,
    version,
    JSON.stringify(profile),
  );
  return version;
}
type Change = z.infer<typeof changes>;
function transaction(db: DatabaseSync, user: Identity, change?: Change) {
  const key = createHash("sha256")
    .update(JSON.stringify([user.portal, user.issuer, user.subject]))
    .digest("hex");
  db.exec(
    "PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS preferences(owner TEXT PRIMARY KEY, version TEXT NOT NULL, data TEXT NOT NULL); BEGIN IMMEDIATE",
  );
  const row = db.prepare("SELECT version,data FROM preferences WHERE owner=?").get(key);
  const current = row?.version ?? "";
  if (change && change.version !== current) return status(409);
  const profile =
    change?.profile ?? (row ? profileSchema.parse(JSON.parse(String(row.data))) : { items: [] });
  const version = change ? persist(db, key, profile) : current;
  db.exec("COMMIT");
  return Response.json(
    { profile, version, binding: user.binding, remaining: user.expires - Date.now() },
    { headers },
  );
}
export async function profileResponse(
  request: Request,
  user: Identity,
  areas: Readonly<Record<string, string>>,
  alive: () => boolean,
) {
  const path = process.env.PORTAL_PROFILE_DB;
  if (!path) return status(404);
  if (!["GET", "POST"].includes(request.method)) return status(405);
  const change = request.method === "GET" ? undefined : await parse(request, user);
  if (change instanceof Response) return change;
  if (!alive() || user.expires <= Date.now()) return status(401);
  if (change?.profile.area && !Object.hasOwn(areas, change.profile.area)) return status(400);
  try {
    const db = new DatabaseSync(path);
    try {
      return transaction(db, user, change);
    } finally {
      db.close();
    }
  } catch {
    return status(503);
  }
}
