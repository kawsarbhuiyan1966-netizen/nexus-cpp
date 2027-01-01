const ALLOWED_COMPILERS = new Set(["g++-15", "g++-15-cpp20", "g++-15-cpp23"]);
const MAX_BODY_BYTES = 1_200_000;
const MAX_FILES = 20;
const MAX_FILE_BYTES = 1_000_000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
async function readJsonLimited(request) {
  if (!request.body) throw new Error("INVALID_JSON");
  const reader = request.body.getReader(), chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("PAYLOAD_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
function safeProjectFile(file) {
  if (!file || typeof file.name !== "string" || typeof file.content !== "string") return false;
  const name = file.name;
  if (name.length > 200 || name.startsWith("/") || name.includes("\\") || name.split("/").some(p => !p || p === "." || p === "..")) return false;
  if (!/^[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+){0,3}$/.test(name)) return false;
  return /\.(cpp|cc|cxx|h|hpp|txt|dat|csv)$/i.test(name);
}
export async function onRequestGet({ request, env }) {
  if (!env.NEXUS_ACCESS_TOKEN) return json({ error: "NEXUS_ACCESS_TOKEN is not configured on the server." }, 503);
  if ((request.headers.get("X-Nexus-Token") || "") !== env.NEXUS_ACCESS_TOKEN) return json({ error: "Access token is missing or incorrect." }, 401);
  return json({ ok: true, service: "NEXUS compiler bridge", compiler: "G++ 15" });
}
export async function onRequestPost({ request, env }) {
  if (!env.ONLINECOMPILER_API_KEY || !env.NEXUS_ACCESS_TOKEN) return json({ error: "Compiler secrets are not configured on the server." }, 503);
  const supplied = request.headers.get("X-Nexus-Token") || "";
  if (supplied.length < 20 || supplied !== env.NEXUS_ACCESS_TOKEN) return json({ error: "Access token is missing or incorrect." }, 401);
  let payload;
  try { payload = await readJsonLimited(request); }
  catch (error) {
    if (error.message === "PAYLOAD_TOO_LARGE") return json({ error: "Project payload is too large." }, 413);
    return json({ error: "Request body must be valid JSON." }, 400);
  }
  const { compiler, code, input = "", files = [], time_limit = 10 } = payload || {};
  if (!ALLOWED_COMPILERS.has(compiler)) return json({ error: "Unsupported C++ standard." }, 400);
  if (typeof code !== "string" || !code.trim()) return json({ error: "No C++ source code was supplied." }, 400);
  if (new TextEncoder().encode(code).length > 100_000) return json({ error: "Main source exceeds 100 KB." }, 413);
  if (typeof input !== "string" || input.length > 40_000) return json({ error: "Standard input must be under 40 KB." }, 400);
  if (!Array.isArray(files) || files.length > MAX_FILES) return json({ error: "A maximum of 20 supporting files is allowed." }, 400);
  let total = 0;
  for (const file of files) {
    if (!safeProjectFile(file)) return json({ error: "A supporting file has an invalid name or type." }, 400);
    total += new TextEncoder().encode(file.content).length;
  }
  if (total > MAX_FILE_BYTES) return json({ error: "Supporting files exceed the 1 MB project limit." }, 413);
  try {
    const upstream = await fetch("https://api.onlinecompiler.io/api/run-code-sync/", {
      method: "POST",
      headers: { "Authorization": env.ONLINECOMPILER_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ compiler, code, input, files, time_limit: Math.max(1, Math.min(Number(time_limit) || 10, 10)), memory_limit: 256 })
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return json({ error: result.error || result.detail || "Compiler provider request failed." }, upstream.status === 429 ? 429 : 502);
    return json(result);
  } catch { return json({ error: "Compiler provider could not be reached." }, 502); }
}