# NEXUS C++

NEXUS C++ is a lightweight browser-based C++ workspace with a VS Code-inspired dark workbench. It is deployed as a Cloudflare Worker with Workers Static Assets. The Worker serves the browser UI and securely proxies compile requests to OnlineCompiler.io.

## Features

- CodeMirror 6 editor with C++ syntax highlighting, line numbers, bracket matching, indentation and editor search.
- Multi-file workspace for `.cpp`, `.cc`, `.cxx`, `.h`, `.hpp`, `.txt`, `.dat` and `.csv`.
- Browser-local autosave.
- C++17, C++20 and C++23 selection.
- Build and run with standard input, stdout, compiler stderr and exit status.
- Compiler messages displayed in the Problems panel.
- A protected Worker API endpoint; the upstream compiler key stays server-side.

## Cloudflare deployment (current Workers Builds flow)

This repository is configured for **Cloudflare Workers Builds + Workers Static Assets**, not Pages Functions. Cloudflare's current recommendation for new Git-connected web apps is Workers Builds.

1. In Cloudflare, choose **Workers & Pages → Create application → From Git repository → Continue with GitHub**, then select this repository and the `main` branch.
2. Use these build settings:
   - Build command: leave blank (or `exit 0` if the form requires a command).
   - Deploy command: `npx wrangler deploy`.
   - Preview command: keep the Cloudflare default `npx wrangler preview`.
   - Root directory / Path: `/` (repository root).
   - Build caching: leave enabled.
3. For the Build API token field, select an existing Cloudflare **Build token** or create one using Cloudflare's build-token flow. This is a CI deployment credential, not the OnlineCompiler API key and not the NEXUS workspace access token. Do not paste a random string here.
4. Save and deploy. The Worker uses `wrangler.jsonc`, `src/index.js`, and the `public/` directory. The static site is served from `public/index.html`; `/api/*` is routed through the Worker.
5. After the first deployment, open the Worker project **Settings → Variables and Secrets** and add these as encrypted runtime secrets (not build-time variables):
   - `ONLINECOMPILER_API_KEY` — the API key from your OnlineCompiler.io account.
   - `NEXUS_ACCESS_TOKEN` — a private random token of at least 32 characters.
6. Redeploy after adding secrets if Cloudflare asks you to. Open the deployed `workers.dev` URL, select **Settings** inside NEXUS, enter the same `NEXUS_ACCESS_TOKEN`, leave the endpoint as `/api/run`, and save.
7. Test the connection, then run the sample `main.cpp`.

Do not commit either runtime secret to GitHub. The browser sends the NEXUS access token to your Worker; only the Worker sends the OnlineCompiler API key to the compiler provider.

## Architecture

- `public/index.html`: browser IDE and editor.
- `src/index.js`: Cloudflare Worker entry point. Routes `/api/run` to the compiler bridge and sends other requests to the static asset binding.
- `functions/api/run.js`: shared compiler bridge implementation and validation.
- `wrangler.jsonc`: Worker entry point, static asset directory and API routing configuration.
- `tests/run.test.js`: Node tests for compiler request validation and forwarding.

The Worker runs before static asset handling for `/api/*`, as configured by `assets.run_worker_first`. Other static files are served by Cloudflare's asset system.

## Compiler choices

- `g++-15` — G++ 15 / C++17
- `g++-15-cpp20` — G++ 15 / C++20
- `g++-15-cpp23` — G++ 15 / C++23

Supporting C++ source files are sent separately to the compiler provider to avoid duplicate definitions.

## Limitations

This is an initial lightweight IDE, not a full VS Code replacement. It does not currently provide GDB breakpoints, stepping, watch windows, live variable inspection, a persistent shell, project import/export, or interactive stdin after a program starts. Compiler output is shown and can help diagnose errors, but the app is not an AI reviewer and cannot prove logical correctness.

Project files and the workspace token are stored in the current browser's `localStorage`. Back up important code separately. Code is sent to OnlineCompiler.io when Build & Run is clicked; do not submit passwords, private keys, or confidential source code. The editor loads CodeMirror from `esm.sh`, so an internet connection is required.

The compiler bridge validates compiler choice, source size, file count, filenames and supporting-file sizes, and limits requested execution time and memory. Submitted code runs on the compiler provider's service, not inside the Cloudflare Worker.

## Tests

Run locally with Node.js:

```bash
npm test
```
