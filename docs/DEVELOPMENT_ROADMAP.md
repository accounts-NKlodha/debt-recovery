# Development Roadmap - CA Debt Recovery Manager

## MVP Milestone
The initial release serves as a stable local MVP. Key focus is to build:
1. Shell structure & UI components.
2. Robust, secure preload bridge.
3. XML/CSV Parser engine.
4. Flexible manual invoice review screen.
5. Persistent local job scheduler.

## Future Milestones

### Milestone 2: Native Secrets and Windows Integration
- Integrate native `node-keytar` for securely accessing the Windows Credential Manager.
- Export invoices directly as Excel sheets formatted for the official GST offline tool.

### Milestone 3: Real WhatsApp/Email Delivery
- Swap `MockWhatsAppProvider` with an actual AiSensy Client API implementation.
- Swap `MockEmailProvider` with OAuth-enabled Gmail API integration.

### Milestone 4: MSME ODR Portal Assistant
- Provide a guided browser automation adapter using Playwright.
- Note: Automating the ODR filing must require manual validation of the filled details at each form step.
