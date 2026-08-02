# Architecture - CA Debt Recovery Manager

## Secure Electron Architecture
The application adheres to modern Electron security standards to prevent arbitrary code execution, filesystem leaks, or malicious exploits:

1. **Context Isolation**: `webPreferences.contextIsolation` is explicitly enabled. The renderer process runs in an isolated context.
2. **Node Integration Disabled**: `nodeIntegration` is disabled in the renderer, preventing direct import of Node.js modules (like `fs`, `child_process`, `mongoose`) in the React frontend.
3. **Type-Safe Preload Bridge**: IPC communication occurs via a typed, secure preload bridge (`window.electronAPI`).
4. **Validated IPC Payloads**: The main process validates and sanitizes all inputs received from the IPC channels before executing any operation.
5. **Database Sandboxing**: No direct MongoDB queries are issued by React. Instead, they are passed through specific IPC service functions.
6. **No Direct FS Access**: The UI cannot write directly to the local filesystem. All file actions go through localized Electron file dialog handlers or specific API calls.
7. **No Eval**: JavaScript dynamic evaluation is avoided.

## Code Organization & Layering

The application is structured into domain packages and a desktop shell:

```
+--------------------------------------------------------+
|                      React UI                          | (Renderer Process)
+--------------------------------------------------------+
                           |
                     Preload Bridge
                           |
+--------------------------------------------------------+
|                   Electron Main                        | (Main Process)
+--------------------------------------------------------+
                           |
  +------------------------+--------------------------+
  |                        |                          |
  v                        v                          v
Scheduler             Integrations             Invoice Parser
  |                        |                          |
  +------------------------+--------------------------+
                           |
                    Database Repos
                           |
                     MongoDB/Mongoose
```

- `@ca-debt/shared`: Schema declarations (Zod), status definitions, validations. Used by both Main and Renderer processes.
- `@ca-debt/database`: Database connection logic, models (Users, Clients, Debtors, Invoices, Recovery Cases, Audit Logs), repositories, and transaction tools.
- `@ca-debt/scheduler`: Persistent scheduler that manages delayed jobs, retries, and office-hour constraints.
- `@ca-debt/integrations`: Connectors to email and WhatsApp engines with standard mock skeletons.
- `@ca-debt/invoice-parser`: Extract metadata, parse Tally XML and CSV formats, and evaluate data integrity.
- `@ca-debt/document-generator`: Render PDFs/HTML templates for Roadmaps, Checklist, and Engagement Letters.
