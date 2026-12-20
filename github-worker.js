const API_VERSION = "2022-11-28";
const MANIFEST_PATH = "kolo_karty/shared-cards.json";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_REQUEST_BYTES = Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 8192;
const MAX_SHARED_CARDS = 1000;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Admin-Token",
    "Access-Control-Max-Age": "86400"
  };
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
    }
  });
}
async function readJsonLimited(request) {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    const error = new Error("Żądanie przekracza dozwolony rozmiar.");
    error.status = 413;
    throw error;
  }
  if (!request.body) {
    const error = new Error("Brak danych żądania.");
    error.status = 400;
    throw error;
  }
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_REQUEST_BYTES) {
        await reader.cancel();
        const error = new Error("Obraz jest za duży (limit 2 MB).");
        error.status = 413;
        throw error;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); }
  catch {
    const error = new Error("Nieprawidłowe dane żądania.");
    error.status = 400;
    throw error;
  }
}
async function enforceRateLimit(binding, request, bucket, limitLabel) {
  if (!binding || typeof binding.limit !== "function") {
    return json({ error: "Worker nie ma skonfigurowanego limitu bezpieczeństwa dla tej operacji." }, 503);
  }
  const ip = request.cf?.connectingIp || request.headers.get("CF-Connecting-IP") || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(ip)));
  const key = bucket + ":" + [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
  try {
    const result = await binding.limit({ key });
    return result?.success ? null : json({ error: "Za dużo żądań. Odczekaj chwilę i spróbuj ponownie." }, 429);
  } catch {
    return json({ error: "Nie udało się sprawdzić limitu bezpieczeństwa. Spróbuj ponownie za chwilę." }, 503);
  }
}
function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
  }
  return btoa(binary);
}
function fromBase64(value) {
  const binary = atob(String(value || "").replace(/\s/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function apiUrl(env, path) {
  const owner = encodeURIComponent(env.GITHUB_OWNER);
  const repo = encodeURIComponent(env.GITHUB_REPO);
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/${owner}/${repo}/contents/${safePath}`;
}
function githubHeaders(env, jsonBody = false) {
  const headers = {
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": API_VERSION,
    "User-Agent": "Oslo-Roleplay-Card-Library"
  };
  if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  if (jsonBody) headers["Content-Type"] = "application/json";
  return headers;
}
async function readManifest(env) {
  const url = apiUrl(env, MANIFEST_PATH) + "?ref=" + encodeURIComponent(env.GITHUB_BRANCH || "main");
  const response = await fetch(url, { headers: githubHeaders(env) });
  if (response.status === 404) return { items: [], sha: null };
  if (!response.ok) throw new Error("Nie udało się odczytać wspólnej galerii z GitHuba.");
  const file = await response.json();
  let items = [];
  try {
    const parsed = JSON.parse(fromBase64(file.content));
    if (Array.isArray(parsed.items)) items = parsed.items.filter(item => item && typeof item.name === "string" && typeof item.imageUrl === "string");
  } catch {}
  return { items, sha: file.sha || null };
}
const ARCHIVE_PATH = "kolo_karty/shared-cards-archive.json";
async function readArchive(env) {
  const url = apiUrl(env, ARCHIVE_PATH) + "?ref=" + encodeURIComponent(env.GITHUB_BRANCH || "main");
  const response = await fetch(url, { headers: githubHeaders(env) });
  if (response.status === 404) return { items: [], sha: null };
  if (!response.ok) throw new Error("Nie udało się odczytać archiwum kart.");
  const file = await response.json();
  let items = [];
  try {
    const parsed = JSON.parse(fromBase64(file.content));
    if (Array.isArray(parsed.items)) items = parsed.items.filter(item => item && typeof item.id === "string");
  } catch {}
  return { items, sha: file.sha || null };
}
function isAdminRequest(request, env) {
  const expected = String(env.ADMIN_DELETE_TOKEN || "").trim();
  const provided = String(request.headers.get("X-Admin-Token") || "").trim();
  if (!expected || !provided || expected.length !== provided.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  return difference === 0;
}
async function putFile(env, path, contentBase64, message, sha = null) {
  const body = {
    message,
    content: contentBase64,
    branch: env.GITHUB_BRANCH || "main"
  };
  if (sha) body.sha = sha;
  return fetch(apiUrl(env, path), {
    method: "PUT",
    headers: githubHeaders(env, true),
    body: JSON.stringify(body)
  });
}
function parseImage(dataUrl) {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || "");
  if (!match) return null;
  const base64 = match[2];
  const bytes = Math.floor(base64.length * 3 / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
  if (!bytes || bytes > MAX_IMAGE_BYTES) return null;
  return { extension: match[1] === "jpeg" ? "jpg" : match[1], base64, bytes };
}
async function handlePost(request, env) {
  if (!env.GITHUB_TOKEN) return json({ error: "Worker nie ma ustawionego sekretu GITHUB_TOKEN." }, 503);
  const limited = await enforceRateLimit(env.CARD_WRITE_LIMITER, request, "card-upload", "upload");
  if (limited) return limited;
  let payload;
  try { payload = await readJsonLimited(request); }
  catch (error) { return json({ error: error.message || "Nieprawidłowe dane żądania." }, error.status || 400); }
  const name = String(payload?.name || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 80);
  const image = parseImage(payload?.image);
  if (!name || !image) return json({ error: "Podaj nazwę karty oraz obraz PNG, JPG lub WebP do 2 MB." }, 400);

  let manifest;
  try { manifest = await readManifest(env); } catch (error) { return json({ error: error.message }, 502); }
  if (manifest.items.length >= MAX_SHARED_CARDS) return json({ error: "Wspólna galeria osiągnęła limit 1000 kart." }, 413);

  const id = crypto.randomUUID().replace(/-/g, "");
  const imagePath = `kolo_karty/shared-cards/${id}.${image.extension}`;
  const imageUrl = `https://raw.githubusercontent.com/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/${env.GITHUB_BRANCH || "main"}/${imagePath}`;
  try {
    const uploaded = await putFile(env, imagePath, image.base64, `Dodaj wspólną kartę: ${name.slice(0, 50)}`);
    if (!uploaded.ok) return json({ error: `Nie udało się wysłać obrazu do GitHuba (${uploaded.status}).` }, 502);

    const item = { id, name, imageUrl, createdAt: new Date().toISOString() };
    for (let attempt = 0; attempt < 4; attempt++) {
      const current = attempt === 0 ? manifest : await readManifest(env);
      const updatedItems = [...current.items, item];
      const manifestPayload = JSON.stringify({ items: updatedItems }, null, 2) + "\n";
      const result = await putFile(env, MANIFEST_PATH, toBase64(new TextEncoder().encode(manifestPayload)), "Zaktualizuj wspólną galerię kart", current.sha);
      if (result.ok) return json({ item, count: updatedItems.length }, 201);
      if (result.status !== 409 && result.status !== 422) return json({ error: `Nie udało się zapisać listy kart (${result.status}).` }, 502);
    }
    return json({ error: "Galeria była równocześnie zmieniana. Spróbuj ponownie." }, 409);
  } catch (error) {
    return json({ error: error.message || "Błąd zapisu do GitHuba." }, 502);
  }
}
async function handleDelete(request, env, id) {
  if (!String(env.ADMIN_DELETE_TOKEN || "").trim()) return json({ error: "Klucz ADMIN_DELETE_TOKEN nie jest skonfigurowany w Workerze." }, 503);
  if (!isAdminRequest(request, env)) return json({ error: "Nieprawidłowy klucz administratora. Uprawnienia konta Cloudflare nie są wymagane." }, 403);
  if (!env.GITHUB_TOKEN) return json({ error: "Worker nie ma ustawionego sekretu GITHUB_TOKEN." }, 503);
  const limited = await enforceRateLimit(env.CARD_DELETE_LIMITER, request, "card-delete", "delete");
  if (limited) return limited;
  if (!/^[a-f0-9]{32}$/i.test(id)) return json({ error: "Nieprawidłowy identyfikator karty." }, 400);
  try {
    const manifest = await readManifest(env);
    const item = manifest.items.find(card => card.id === id);
    if (!item) return json({ error: "Karty nie ma już we wspólnej galerii." }, 404);

    let archived = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      const archive = await readArchive(env);
      if (archive.items.some(card => card.id === id)) { archived = true; break; }
      const payload = JSON.stringify({ items: [...archive.items, { ...item, archivedAt: new Date().toISOString() }] }, null, 2) + "\n";
      const result = await putFile(env, ARCHIVE_PATH, toBase64(new TextEncoder().encode(payload)), "Archiwizuj kartę: " + String(item.name).slice(0, 50), archive.sha);
      if (result.ok) { archived = true; break; }
      if (result.status !== 409 && result.status !== 422) return json({ error: "Nie udało się zachować karty w archiwum (" + result.status + ")." }, 502);
    }
    if (!archived) return json({ error: "Archiwum było równocześnie zmieniane. Spróbuj ponownie." }, 409);

    for (let attempt = 0; attempt < 4; attempt++) {
      const current = attempt === 0 ? manifest : await readManifest(env);
      const updatedItems = current.items.filter(card => card.id !== id);
      if (updatedItems.length === current.items.length) return json({ deleted: true, archived: true, count: updatedItems.length });
      const payload = JSON.stringify({ items: updatedItems }, null, 2) + "\n";
      const result = await putFile(env, MANIFEST_PATH, toBase64(new TextEncoder().encode(payload)), "Usuń kartę ze wspólnej galerii", current.sha);
      if (result.ok) return json({ deleted: true, archived: true, count: updatedItems.length });
      if (result.status !== 409 && result.status !== 422) return json({ error: "Karta jest w archiwum, ale nie udało się zaktualizować wspólnej galerii (" + result.status + ")." }, 502);
    }
    return json({ error: "Karta została zachowana w archiwum, ale galeria była równocześnie zmieniana. Spróbuj ponownie." }, 409);
  } catch (error) {
    return json({ error: error.message || "Nie udało się usunąć karty." }, 502);
  }
}
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
    const url = new URL(request.url);
    if (url.pathname === "/api/cards" && request.method === "GET") {
      const limited = await enforceRateLimit(env.CARD_READ_LIMITER, request, "card-read", "read");
      if (limited) return limited;
      try {
        const manifest = await readManifest(env);
        return json({ items: manifest.items });
      } catch (error) {
        return json({ error: error.message || "Nie udało się odczytać galerii." }, 502);
      }
    }
    if (url.pathname === "/api/cards" && request.method === "POST") return handlePost(request, env);
    const deleteMatch = url.pathname.match(/^\/api\/cards\/([a-f0-9]{32})$/i);
    if (deleteMatch && request.method === "DELETE") return handleDelete(request, env, deleteMatch[1]);
    return json({ error: "Nie znaleziono endpointu." }, 404);
  }
};
