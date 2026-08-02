# Assumptions & Decisions - CA Debt Recovery Manager

## Key Sensible Assumptions

1. **Local Desktop Only**:
   - The application runs strictly on the client's local computer.
   - It only works when the computer is turned on.
   - Scheduled tasks (like reminders) that should have run overnight or while the app was closed are queued and run as catch-up jobs on application start.

2. **No Real Government Portals**:
   - The app does not login or interact with the actual GST or MSME portals.
   - It prepares data files (JSON, CSV format) that can be easily copy-pasted or uploaded in the future.
   - All portal integrations are mock layouts.

3. **Database Setup**:
   - Default local installation of MongoDB is assumed.
   - For tests, an in-memory database server (`mongodb-memory-server`) is used to guarantee isolated and fast tests.

4. **Paise-Based Calculations (Integer Financials)**:
   - Floating-point calculations can introduce rounding errors.
   - All invoice amounts, tax components (CGST, SGST, IGST), receipts, and adjustments are saved and calculated in integer **paise** (1 INR = 100 paise).
   - Division only occurs during final rendering in the UI.

5. **Office-Hours Boundaries**:
   - The default working window is 9:00 AM to 7:00 PM Asia/Kolkata.
   - To avoid triggering errors, overnight scheduler delays are not classified as permanently failed; instead, they catch up on startup during standard working hours.
   - Cutoff for starting automated tasks on external portals is hard capped at 6:30 PM.
