# Windows Desktop Setup - CA Debt Recovery Manager

## Setup Instructions

1. **Prerequisites**:
   - Install **Node.js** (LTS version, v20 or higher) from the official website.
   - Install **pnpm** globally: `npm install -g pnpm`.
   - Install **MongoDB Community Server** and verify it runs as a Windows Service (`services.msc` -> `MongoDB Server` -> Running).

2. **Clone and Install**:
   - Run `pnpm install` in the repo root directory.

3. **Database Client Configuration**:
   - Install MongoDB Compass to view collection entries in a visual environment.
   - Create a local database named `ca-debt-recovery`.

4. **Running Application**:
   - To launch the desktop application: `pnpm run dev`.

5. **Safe Shutdown**:
   - Always shut down using the "Safe Shutdown" button in the Automation Centre to prevent corrupting active local parser states.
