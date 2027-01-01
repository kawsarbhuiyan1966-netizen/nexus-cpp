# NEXUS C++

NEXUS C++ is a lightweight, browser-based C++ workspace with a VS Code-inspired dark workbench. It is designed for learning and small-to-medium practice projects on modest computers.

## Features

- CodeMirror 6 editor with C++ syntax highlighting, line numbers, bracket matching, indentation and editor search.
- Multiple `.cpp`, `.cc`, `.cxx`, `.h` and `.hpp` files, plus `.txt`, `.dat` and `.csv` data files.
- Create, rename, delete, switch and search project files.
- Browser-local autosave and JSON project import/export.
- C++17, C++20 and C++23 selection using G++ 15.
- Build-and-run through OnlineCompiler.io's synchronous G++ API, via a Cloudflare Pages Function.
- Standard input, stdout, compiler stderr, exit status, runtime and memory reporting.
- Clickable compiler diagnostics, bracket/include pre-flight checks, and plain-language explanations for common errors.
- Automated tests for the compiler bridge's validation/security and the multi-file compiler request construction.

## Important limitations

This is not a full VS Code clone. It does not provide a persistent shell or a native GDB debugger. The hosted compiler accepts standard input once at program start; it cannot receive new interactive input while a program is already running. Breakpoints, stepping, watch windows and live variable inspection are not implemented. NEXUS explains compiler and runtime messages, but it cannot prove that an arbitrary program is logically correct.

Project files are saved in the current browser's `localStorage`, not in a cloud account. Export a JSON backup regularly, especially before clearing browser data or switching devices. Code is sent to OnlineCompiler.io when Build & Run is clicked. Review that provider's current privacy/security terms and do not submit passwords, private keys, or confidential source code.

The editor loads CodeMirror packages from `esm.sh`, so an internet connection is required to load the editor. The application itself is a small static website; compilation happens on the provider's isolated execution service, not on the user's computer or in the Cloudflare Worker.

## Deploy for free with GitHub and Cloudflare Pages

GitHub stores the source. Cloudflare Pages hosts the website and `/api/run` function. OnlineCompiler.io supplies the C++ compiler. Each service has its own free-tier limits and terms, which can change.

1. Push the contents of this repository to a **public** GitHub repository.
2. In Cloudflare, open **Workers & Pages → Create application → Pages → Connect to Git** and select this repository.
3. Choose **None** as the framework preset, use `main` as the production branch, set the build command to `exit 0`, and set the build output directory to `.`. There is no bundling/build step; the root `index.html`, assets and `functions/` directory are deployed as-is.
4. Deploy the Pages project. The `functions/api/run.js` file exposes the `/api/run` route. `_routes.json` limits Function invocation to `/api/*`.
5. Create an API key from the OnlineCompiler.io API dashboard. In Cloudflare Pages project **Settings → Variables and Secrets**, add both values as encrypted secrets:
   - `ONLINECOMPILER_API_KEY` — the OnlineCompiler REST API key.
   - `NEXUS_ACCESS_TOKEN` — a random private token with at least 32 characters. Do not put either secret in this repository.
6. Trigger a new deployment after setting the secrets.
7. Open the deployed NEXUS site, open Settings, paste the same `NEXUS_ACCESS_TOKEN` into **Workspace access token**, keep the endpoint as `/api/run`, save, and click **Test connection**.
8. Open `main.cpp`, enter any required program input in the **INPUT** panel, and press **Build & Run**.

The compiler API key is sent only from the Cloudflare Function to the compiler provider. The browser sends the separate workspace access token to your own `/api/run` route. Keep the workspace token private and don't commit it to GitHub.

### Compiler mapping

- `g++-15` — G++ 15, GNU C++17 default.
- `g++-15-cpp20` — G++ 15 with GNU C++20.
- `g++-15-cpp23` — G++ 15 with GNU C++23.

The provider compiles and links additional `.cpp`, `.cc` and `.cxx` files sent in the `files` array. NEXUS deliberately sends implementation files separately rather than including them into the main source, avoiding duplicate definitions.

## Local preview and tests

You can serve the static UI locally with any static HTTP server, but the compiler route requires the Cloudflare Pages Function and its secrets. For a full local Pages preview, install Wrangler, create an untracked `.dev.vars` file with the two secrets, and run `wrangler pages dev .` from this directory. Never commit `.dev.vars`.

Run the automated tests with Node.js:

```bash
npm test
```

## Keyboard shortcuts

- `Ctrl+S` — save in this browser
- `Ctrl+N` — create a file
- `Ctrl+F` — find in the current file
- `F5` — build and run
- `Tab` / `Shift+Tab` — indent / outdent

## Security notes

The Pages Function validates the compiler ID, source size, file count, supported filenames and total file size; it caps execution time at 10 seconds and memory at 256 MB. The provider documents per-run sandbox isolation and no network access. The NEXUS bridge never runs submitted code in the Cloudflare Worker and never returns the provider API key to the browser. This is a learning tool, not a security boundary for confidential code.
