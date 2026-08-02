# Windows Desktop Setup - CA Debt Recovery Manager

## Setup Instructions

1. **Prerequisites**:
   - Install **Node.js** (LTS version, v20 or higher) from the official website.
   - Install **pnpm** globally: `npm install -g pnpm`.
   - Install **MongoDB Community Server** and verify it runs as a Windows Service (`services.msc` -> `MongoDB Server` -> Running).

2. **Clone and Install**:
   - Run `pnpm install` in the repo root directory.
   - **Crucial Build Approvals Note**: If `pnpm` prompts you with a warning/error about ignored builds:
     ```
     [ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: electron@28.3.3, esbuild@0.21.5
     ```
     Execute the following approval command to authorize these scripts locally:
     ```powershell
     pnpm approve-builds
     ```
     Or explicitly approve them individually:
     ```powershell
     pnpm approve-builds --filter electron
     pnpm approve-builds --filter esbuild
     ```
     This authorizes `esbuild` and `electron` local pre-compiled bundles to unpack themselves correctly on Windows.

3. **Database Client Configuration**:
   - Install MongoDB Compass to view collection entries in a visual environment.
   - Create a local database named `ca-debt-recovery`.

4. **Running Application**:
   - To launch the desktop application: `pnpm run dev`.

5. **Safe Shutdown**:
   - Always shut down using the "Safe Shutdown" button in the Automation Centre to prevent corrupting active local parser states.
