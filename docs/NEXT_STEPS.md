# Next Steps - CA Debt Recovery Manager

## Gaps Identified & Audit Reminders
During our rigorous senior engineering review, we identified the following strategic next tasks:

1. **Production Packaging**:
   - Set up `electron-builder` to bundle the monorepo output into signed Windows `.msi` installers.
   - Configure code-signing certificates to bypass Windows SmartScreen prompts on client machines.

2. **Securing Local Storage Files**:
   - Implement symmetric local encryption (e.g. AES-256) for parsed XML/CSV/PDF invoice documents written to local disk directories to satisfy data privacy compliance.

3. **Live Adapters Configuration**:
   - Create fully functional OAuth hooks for Gmail integration and official Meta Cloud API keys for sending active WhatsApp notifications (swapping out mock providers).

4. **Multi-User Station Support**:
   - Add local pin-based authorization or Windows Hello biometric integration for firms where multiple CA managers share a single workstation computer.
