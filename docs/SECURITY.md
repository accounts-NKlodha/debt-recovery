# Security Guidelines - CA Debt Recovery Manager

## Strict Electron Isolation Policies

1. **Context Isolation**:
   - `webPreferences.contextIsolation` is set to `true`. This creates a separate JS execution context for the renderer process.
   - It blocks access to global APIs like `require()` or `process` in the React frontend.

2. **No Node Integration**:
   - `webPreferences.nodeIntegration` is set to `false`.
   - Prevents prototype pollution attacks from executing Node APIs.

3. **Secure Preload Bridge**:
   - A whitelist of authorized IPC events (channels) is established in `src/preload/index.ts`.
   - React components only call methods on `window.electronAPI`, which triggers `ipcRenderer.invoke` or `ipcRenderer.send`.

4. **Input Validation**:
   - All IPC parameters received in the main process are validated against Zod schemas.

5. **No Directory Traversal / Arbitrary FS access**:
   - The UI does not handle absolute file path inputs directly.
   - File uploads require invoking Electron's secure native Dialogs.

## Secret Storage
- API keys, portal passwords, and token values must not be hardcoded or written to raw JSON database tables.
- A future production rollout will hook into **Windows Credential Manager** via native node addons like `node-keytar` or similar secured system vaults.
