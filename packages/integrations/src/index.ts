export interface WhatsAppMessageResponse {
  messageId: string;
  status: "queued" | "sent" | "delivered" | "failed";
  errorMessage?: string;
}

export interface WhatsAppProvider {
  sendTemplateMessage(
    to: string,
    templateName: string,
    variables: Record<string, string>,
  ): Promise<WhatsAppMessageResponse>;

  sendDocumentMessage(
    to: string,
    documentUrl: string,
    fileName: string,
    caption?: string,
  ): Promise<WhatsAppMessageResponse>;

  getMessageStatus(
    messageId: string,
  ): Promise<{
    status: "queued" | "sent" | "delivered" | "failed";
    error?: string;
  }>;
}

export interface EmailMessageResponse {
  messageId: string;
  status: "queued" | "sent" | "failed";
  errorMessage?: string;
}

export interface EmailProvider {
  sendEmail(
    to: string,
    subject: string,
    body: string,
    attachments?: Array<{ filename: string; path: string }>,
  ): Promise<EmailMessageResponse>;
}

// --- MOCK WHATSAPP PROVIDER ---
export class MockWhatsAppProvider implements WhatsAppProvider {
  async sendTemplateMessage(
    to: string,
    templateName: string,
    variables: Record<string, string>,
  ): Promise<WhatsAppMessageResponse> {
    console.log(
      `[MockWhatsApp] Sending template message "${templateName}" to ${to} with vars:`,
      variables,
    );
    const mockMessageId = `mock-wa-${Math.random().toString(36).substring(2, 11)}`;
    return {
      messageId: mockMessageId,
      status: "sent",
    };
  }

  async sendDocumentMessage(
    to: string,
    documentUrl: string,
    fileName: string,
    caption?: string,
  ): Promise<WhatsAppMessageResponse> {
    console.log(
      `[MockWhatsApp] Sending document "${fileName}" (${documentUrl}) to ${to} with caption: "${caption}"`,
    );
    const mockMessageId = `mock-wa-doc-${Math.random().toString(36).substring(2, 11)}`;
    return {
      messageId: mockMessageId,
      status: "sent",
    };
  }

  async getMessageStatus(
    messageId: string,
  ): Promise<{
    status: "queued" | "sent" | "delivered" | "failed";
    error?: string;
  }> {
    const statuses: Array<"queued" | "sent" | "delivered"> = [
      "queued",
      "sent",
      "delivered",
    ];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    return { status };
  }
}

// --- AISENSY ADAPTER SKELETON (NO ACTUAL REQUESTS) ---
export class AiSensyWhatsAppProvider implements WhatsAppProvider {
  private apiKey: string;

  constructor(apiKey: string = "MOCK_AISENSY_KEY") {
    this.apiKey = apiKey;
  }

  async sendTemplateMessage(
    to: string,
    templateName: string,
    variables: Record<string, string>,
  ): Promise<WhatsAppMessageResponse> {
    console.log(
      `[AiSensy] Mocking AiSensy sendTemplateMessage. (API Key: ${this.apiKey.substring(0, 4)}***)`,
    );
    return {
      messageId: `aisensy-${Date.now()}`,
      status: "queued",
    };
  }

  async sendDocumentMessage(
    to: string,
    documentUrl: string,
    fileName: string,
    caption?: string,
  ): Promise<WhatsAppMessageResponse> {
    console.log(`[AiSensy] Mocking AiSensy sendDocumentMessage.`);
    return {
      messageId: `aisensy-doc-${Date.now()}`,
      status: "queued",
    };
  }

  async getMessageStatus(
    messageId: string,
  ): Promise<{
    status: "queued" | "sent" | "delivered" | "failed";
    error?: string;
  }> {
    return { status: "sent" };
  }
}

// --- MOCK EMAIL PROVIDER ---
export class MockEmailProvider implements EmailProvider {
  async sendEmail(
    to: string,
    subject: string,
    body: string,
    attachments?: Array<{ filename: string; path: string }>,
  ): Promise<EmailMessageResponse> {
    console.log(`[MockEmail] Sending email to ${to} with subject "${subject}"`);
    if (attachments && attachments.length > 0) {
      console.log(
        `[MockEmail] Attachments attached:`,
        attachments.map((a) => a.filename),
      );
    }
    return {
      messageId: `mock-email-${Math.random().toString(36).substring(2, 11)}`,
      status: "sent",
    };
  }
}

// --- GMAIL ADAPTER SKELETON (NO ACTUAL REQUESTS) ---
export class GmailEmailProvider implements EmailProvider {
  private clientSecret: string;

  constructor(clientSecret: string = "MOCK_GMAIL_SECRET") {
    this.clientSecret = clientSecret;
  }

  async sendEmail(
    to: string,
    subject: string,
    body: string,
    attachments?: Array<{ filename: string; path: string }>,
  ): Promise<EmailMessageResponse> {
    console.log(
      `[Gmail] Mocking Gmail sendEmail. (Secret: ${this.clientSecret.substring(0, 4)}***)`,
    );
    return {
      messageId: `gmail-${Date.now()}`,
      status: "sent",
    };
  }
}
