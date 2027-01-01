import { onRequestGet, onRequestPost } from "../functions/api/run.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/run") {
      if (request.method === "GET") return onRequestGet({ request, env });
      if (request.method === "POST") return onRequestPost({ request, env });
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { "Allow": "GET, POST", "Cache-Control": "no-store" }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
