# Testing Strategy - CA Debt Recovery Manager

## Testing Philosophy
The application maintains separate, isolated test environments to avoid side-effects.

## Test Stack
- **Runner**: Vitest
- **DOM Assertions**: React Testing Library
- **In-Memory Database**: `mongodb-memory-server`

## Coverage Areas
- **Client Validation**: Verification of Indian mobile and GSTIN regex models.
- **Tally Parsers**: Unit tests validating correct extraction of taxable value, CGST, SGST, IGST, invoice number, and outstanding calculation.
- **Financial Math**: Ensuring no rounding discrepancies occur by strictly using integer **paise** representation.
- **Scheduler Catchup**: Simulating app startup delays to confirm missed overnight tasks are correctly executed.
- **Recovery Case Transitions**: Ensuring a recovery case cannot leap from `draft` to `reminder_sent` without going through `recovery_approved`.
- **Electron Shell Mocking**: Intercepting IPC invocations to test React screens in standard browsers.
