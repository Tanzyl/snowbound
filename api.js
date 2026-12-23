const Christmas = Date.UTC(2026, 11, 25);
const capacity = 18;
const types = new Set(["snowman", "bunny", "fox", "person", "cottage", "bench", "train"]);
const reply = (body, status = 200) => Response.json(body, {
  status, headers: {"Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer"}
});
const fail = (error, status = 400) => reply({error}, status);
const clean = value => typeof value === "string" ? value.trim() : "";

async function readInput(req, limit) {
  if (Number(req.headers.get("content-length")) > limit || !req.body) return null;
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let body = "";
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    limit -= value.byteLength;
    if (limit < 0) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, {stream: true});
  }
  try { return JSON.parse(body + decoder.decode()); }
  catch { return null; }
}

async function routes(req, bucket) {
  const url = new URL(req.url);
  const method = req.method;
  const missing = () => fail("We couldn’t find this globe.", 404);
  if (req.headers.get("sec-fetch-site") === "cross-site") return fail("Open the globe first.", 403);
  if (url.pathname === "/api/create" && method === "POST") {
    const input = await readInput(req, 2048);
    const name = clean(input?.name);
    const theme = clean(input?.theme);
    if (!name || name.length > 60 || theme.length > 64) return fail("Check your globe name and theme.");
    const id = crypto.randomUUID(), key = crypto.randomUUID();
    await bucket.put("globes/" + id, JSON.stringify({name, theme, key}));
    return reply({id, key});
  }

  const match = /^\/api\/([a-f0-9-]{36})(?:\/([a-f0-9-]{36}))?$/.exec(url.pathname);
  if (!match) return missing();
  const [, id, itemId] = match;
  const globe = await bucket.get("globes/" + id);
  if (!globe) return missing();
  const {name, theme, key} = await globe.json();
  const owner = req.headers.get("x-key") === key;
  const open = Date.now() >= Christmas;
  const prefix = "slots/" + id + "/";
  const list = async () => (await bucket.list({prefix, include: ["customMetadata"]})).objects;
  if (method === "DELETE" && itemId) {
    if (!owner) return fail("Only the globe owner can remove a memory.", 403);
    const item = (await list()).find(o => o.customMetadata?.id === itemId);
    if (!item) return fail("Memory no longer available.", 404);
    // A unique empty marker frees this slot without racing a simultaneous replacement.
    const removed = await bucket.put(item.key, crypto.randomUUID(), {
      onlyIf: {etagMatches: item.etag}, customMetadata: {empty: "true"}
    });
    return removed ? reply({id: itemId}) : fail("Memory already removed.", 409);
  }
  if (itemId) return missing();
  if (method === "GET") {
    const slots = (await list()).filter(o => o.customMetadata?.id)
      .sort((a,b) => +a.uploaded - +b.uploaded);
    // Locked and guest requests read only the public figurine metadata.
    const items = owner && open
      ? (await Promise.all(slots.map(async slot => {
          const object = await bucket.get(slot.key);
          return object && object.etag === slot.etag ? object.json() : null;
        }))).filter(Boolean)
      : slots.map(({customMetadata: {id, type, color}}) => ({id, type, color}));
    return reply({name, theme, owner, open, items});
  }
  if (method !== "POST") return fail("Unsupported method.", 405);
  const data = await readInput(req, 165000);
  if (!data) return fail("Check the memory or choose a smaller photo.");
  const {type, color} = data;
  const message = clean(data.message), from = clean(data.from), photo = clean(data.photo);
  if (!types.has(type) || typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color))
    return fail("Choose a figurine and a color.");
  if ((!message && !photo) || message.length > 1200 || from.length > 60)
    return fail("Include a note or photo. Keep your note under 1,201 characters.");
  if (photo && (photo.length > 153600 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(photo)))
    return fail("Choose a smaller JPEG photo.");
  const visible = {id: crypto.randomUUID(), type, color};
  const body = JSON.stringify({...visible, message, from, photo});
  // Atomic slot claims bound capacity even if several visitors submit at once.
  const existing = new Map((await list()).map(o => [o.key, o]));
  for (let i = 0; i < capacity; i++) {
    const path = prefix + i, prev = existing.get(path);
    if (prev?.customMetadata?.id) continue;
    const onlyIf = prev ? {etagMatches: prev.etag} : {etagDoesNotMatch: "*"};
    if (await bucket.put(path, body, {onlyIf, customMetadata: visible}))
      return reply({id: visible.id});
  }
  return fail("This globe is full. It holds 18 memories.", 409);
}

export async function api(request, env, onError) {
  try { return await routes(request, env.BUCKET); }
  catch (error) { if (onError) return onError(error); return fail("The snow globe couldn’t connect. Please try again.", 503); }
}
