# Portal Automation Boundaries - CA Debt Recovery Manager

## MSME Eligibility & ODR Filing Flow
**Rule**: No automated legal conclusions are made by the application. MSME eligibility is framed as a review workflow.

1. **Review Checklist**:
   - The user (CA manager) must review the client's MSME (Udyam) registration validity.
   - The user must confirm that the outstanding invoice meets the MSME ODR legal duration criteria (e.g. over 45 days outstanding from acceptance).
   - Only when the CA clicks "Approve Eligibility" is the recovery status updated.

2. **Integration Adapters & Playwright**:
   - Playwright is introduced strictly as a future browser-automation dependency.
   - The automation must NEVER run headlessly without supervision.
   - Standard integration is designed to use a "Semi-Automated Takeover" model:
     - The tool opens a Chromium browser window.
     - The tool pre-fills forms (Client details, debtor name, outstanding amounts).
     - The user is prompted to solve CAPTCHAs or input OTPs sent to their mobile devices.
     - No automatic filing submit buttons should be clicked without explicit human authorization.
