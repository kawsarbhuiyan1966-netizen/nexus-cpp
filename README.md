# NEXUS C++

A compact browser-based C++ workspace with a VS Code-inspired dark theme. The frontend uses CodeMirror 6 and the Cloudflare Pages Function sends builds to the OnlineCompiler G++ service.

## Current features

- C++ syntax highlighting, line numbers, bracket matching, indentation and editor search through CodeMirror.
- A multi-file workspace with `.cpp`, `.cc`, `.cxx`, `.h`, `.hpp`, `.txt`, `.dat` and `.csv` files.
- Browser-local project autosave.
- C++17, C++20 and C++23 compiler selection.
- Build and run with standard input, stdout, compiler stderr and exit status.
- A Problems panel for compiler messages and a Debug Notes panel explaining the current limitations.
- A small Cloudflare Pages Function that protects the upstream compiler API key.

## Honest limitations

This is an initial lightweight build, not a full VS Code replacement. It does not currently provide a persistent shell, GDB breakpoints, stepping, watch windows, live variable inspection, project import/export, or interactive stdin after a program starts. Compiler diagnostics are displayed from the provider's output; they are not an AI code reviewer and cannot prove a program is logically correct.

Project files and the workspace access token are stored in the current browser's `localStorage`. Keep backups of important work. Code is sent to OnlineCompiler.io when Build & Run is clicked; do not submit passwords, private keys or confidential code. The editor loads CodeMirror from `esm.sh`, so internet access is required.

## Free deployment

The GitHub repository stores the source. Cloudflare Pages hosts the static website and `/api/run` function. OnlineCompiler.io provides the C++ compiler. Each service has its own limits and terms, which can change.

1. In Cloudflare, open **Workers & Pages → Create application → Pages → Connect to Git** and select this public repository.
2. Select **None** as the framework preset. Use `main` as the production branch, set the build command to `exit 0`, and the build output directory to `.`.
3. Deploy. Cloudflare Pages will serve `index.html` and the `functions/api/run.js` route. The `_routes.json` file limits Function invocation to `/api/*`.
4. Create an API key in your OnlineCompiler.io account.
5. In Cloudflare Pages **Settings → Variables and Secrets**, add these as encrypted secrets:
   - `ONLINECOMPILER_API_KEY` — your upstream compiler API key.
   - `NEXUS_ACCESS_TOKEN` — a private random token at least 32 characters long.
6. Redeploy after adding the secrets.
7. Open your NEXUS site, select **Settings**, enter the same `NEXUS_ACCESS_TOKEN`, leave the endpoint as `/api/run`, and save. The connection test should report that the bridge is reachable.
8. Enter program input in the INPUT panel if needed, then press **Build & Run**.

Never put either secret in a public source file or commit it to GitHub. The browser sends only the workspace token to your own Pages Function; the Function sends the compiler API key to the provider.

## Compiler choices

- `g++-15` — G++ 15 / C++17 default
- `g++-15-cpp20` — G++ 15 / C++20
- `g++-15-cpp23` — G++ 15 / C++23

Additional C++ source files are sent separately to the compiler provider. They are not textually included in the main file, avoiding duplicate function definitions.

## Tests

Run the compiler bridge tests with Node.js:

```bash
npm test
```

GitHub Actions runs the same tests on pushes and pull requests.

## Security notes

The Pages Function validates the compiler ID, file names, file count, and source and project sizes. It caps requested execution time at 10 seconds and memory at 256 MB. Submitted code runs on the provider's isolated execution service, not inside the Cloudflare Worker. The access token is a simple shared-secret gate, not user authentication or a robust public multi-user security system.
