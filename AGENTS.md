# CA Debt Recovery Manager - Agents

## Product Purpose
CA Debt Recovery Manager is a secure Windows desktop application designed for Chartered Accountancy (CA) firms to manage and recover outstanding trade invoices on behalf of multiple clients. The app automates onboarding workflows, parses Tally Prime invoices, monitors ledgers, queues WhatsApp/email reminders, and prepares cases for GST/MSME ODR review. It runs strictly locally while the office computer is active and catches up missed scheduling upon startup.

## Repository Structure
The project is organized as a production-quality pnpm monorepo:
- `apps/desktop` - Electron + React + TypeScript + Vite desktop application.
- `packages/shared` - Common data validation schemas (Zod), types, and constants.
- `packages/database` - MongoDB (Mongoose) schema models and database connections.
- `packages/scheduler` - MongoDB-backed persistent job queue with catch-up logic and office hours constraints.
- `packages/integrations` - WhatsApp/Email adapters and mock/skeleton implementations.
- `packages/invoice-parser` - Handlers for Tally XML, CSV, JSON, and PDF invoice text extraction with confidence-level determination.
- `packages/document-generator` - Generator for roadmaps, engagement letters, and checklists.
- `docs/` - System architecture, assumptions, next steps, and portal limitations.
- `sample-data/` - Representative invoices, registers, and vouchers.

## Build and Test Commands
- Run `pnpm install` in the root to set up all workspaces.
- Run `pnpm run build` to build the entire monorepo.
- Run `pnpm test` to run all unit and integration tests across workspaces.
- Run `pnpm run seed` to seed development database with mock records.
- Run `pnpm run dev` to start the Electron desktop application.

## Coding Conventions
- Use strict TypeScript mode (`strict: true`). Avoid using `any` type.
- Maintain strict Separation of Concerns (SoC).
- Write atomic, testable functions.
- Keep components responsive and clean.
- Ensure all monetary figures are represented in integer **Paise** to prevent floating-point inaccuracy. No raw float comparisons for currency.

## Security Rules
- Enable `contextIsolation` in the Electron BrowserWindow.
- Disable `nodeIntegration` in the renderer process.
- All IPC payloads must be strictly validated.
- Direct database connections or node file-system APIs must **never** be exposed or used in the React components (renderer).
- Do not store credential values or API keys in standard database collections. Use a mock adapter for a safe local password/credential store.

## Database Conventions
- Schema models are defined inside `packages/database`.
- Every tenant record (e.g., invoices, debtors) must include a `clientId` field.
- Implement soft-deletes (`deletedAt` or `isDeleted`) where justified.
- Track audit metadata for critical changes (e.g., manual rectifications).

## External Integration Conventions
- External actions (WhatsApp, Emails, Portal Actions) must utilize an abstraction layer (interfaces/adapters).
- Real network requests or credentials must be avoided in dev/test; instead, implement fully functional Mock implementations (e.g., `MockWhatsAppProvider`).

## Audit Requirements
- Critical user and system actions must write to an immutable audit logs collection.
- Logs include: client onboarding, correction records, document creation, and job runs.

## Definition of Done
1. App compiles with no TypeScript, ESLint, or Prettier errors.
2. All unit and integration tests pass successfully.
3. Seeding logic works seamlessly.
4. Electron shell starts, and IPC channels function correctly.
5. Code meets security standards (e.g., secure IPC, contextIsolation).
6. Complete documentation is provided in the `docs/` folder.

## Rules for Future Coding Agents
- Respect the folder structures. Always use workspace references for shared packages.
- Never write secrets/passwords/API keys to files. Use `.env` or mockup adapters.
- Never perform automatic legal determinations for MSME ODR; mark as a "review required" state.
