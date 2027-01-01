import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "../functions/api/run.js";
const TOKEN = "test-token-with-at-least-32-characters";
const ENV = { NEXUS_ACCESS_TOKEN: TOKEN, ONLINECOMPILER_API_KEY: "unit-test-api-key" };
const req = (body, token = TOKEN) => new Request("https://nexus.test/api/run", { method: "POST", headers: { "content-type": "application/json", "X-Nexus-Token": token }, body: JSON.stringify(body) });
const read = async r => ({ status: r.status, body: await r.json() });

test("health route requires token", async () => {
  assert.equal((await read(await onRequestGet({ request: new Request("https://nexus.test"), env: {} }))).status, 503);
  assert.equal((await read(await onRequestGet({ request: new Request("https://nexus.test", { headers: { "X-Nexus-Token": "bad" } }), env: ENV }))).status, 401);
  assert.equal((await read(await onRequestGet({ request: new Request("https://nexus.test", { headers: { "X-Nexus-Token": TOKEN } }), env: ENV }))).status, 200);
});
test("rejects unauthorized and unsupported compiler", async () => {
  assert.equal((await read(await onRequestPost({ request: req({ compiler: "g++-15", code: "int main(){}" }, "bad"), env: ENV }))).status, 401);
  assert.equal((await read(await onRequestPost({ request: req({ compiler: "clang", code: "int main(){}" }), env: ENV }))).status, 400);
});
test("rejects traversal and oversized source", async () => {
  assert.equal((await read(await onRequestPost({ request: req({ compiler: "g++-15", code: "int main(){}", files: [{ name: "../x.h", content: "" }] }), env: ENV }))).status, 400);
  assert.equal((await read(await onRequestPost({ request: req({ compiler: "g++-15", code: "x".repeat(100001) }), env: ENV }))).status, 413);
});
test("forwards multi-file code with API key only server-side", async () => {
  const old = globalThis.fetch; let captured;
  globalThis.fetch = async (url, options) => { captured = { url, options, body: JSON.parse(options.body) }; return Response.json({ output: "ok", exit_code: 0 }); };
  try {
    const result = await read(await onRequestPost({ request: req({ compiler: "g++-15", code: '#line 1 "main.cpp"\nint main(){return 0;}', files: [{ name: "util.cpp", content: "int f(){return 1;}" }] }), env: ENV }));
    assert.equal(result.status, 200); assert.equal(captured.body.files.length, 1);
    assert.equal(captured.options.headers.Authorization, "unit-test-api-key");
  } finally { globalThis.fetch = old; }
});
test("rejects malformed JSON", async () => {
  const bad = new Request("https://nexus.test/api/run", { method: "POST", headers: { "X-Nexus-Token": TOKEN }, body: "{bad" });
  assert.equal((await read(await onRequestPost({ request: bad, env: ENV }))).status, 400);
});