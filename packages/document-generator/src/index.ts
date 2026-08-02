export interface ClientDocumentInfo {
  firmName: string;
  email: string;
  mobile: string;
  gstin: string;
  address: string;
  assignedManager: string;
}

const watermarkHeader = `
  <div style="background-color: #ffebeb; color: #cc0000; padding: 10px; border: 1px solid #cc0000; text-align: center; font-weight: bold; margin-bottom: 20px; font-family: sans-serif;">
    DEMO ONLY - DRAFT DOCUMENT - FOR REVIEW
  </div>
`;

export function generateProcessRoadmap(client: ClientDocumentInfo): string {
  return `
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 40px; }
          h1 { color: #2C3E50; border-bottom: 2px solid #2C3E50; padding-bottom: 5px; }
          h2 { color: #16A085; }
          .step { margin-bottom: 15px; padding-left: 10px; border-left: 3px solid #3498DB; }
          .meta { font-style: italic; color: #555; }
        </style>
      </head>
      <body>
        ${watermarkHeader}
        <h1>Trade Invoice Recovery Roadmap</h1>
        <p class="meta">Prepared for: <strong>${client.firmName}</strong></p>
        <p class="meta">Assigned Case Manager: <strong>${client.assignedManager}</strong></p>
        <p class="meta">Date: ${new Date().toLocaleDateString()}</p>

        <h2>Stage 1: Client Onboarding & Ledger Reconciliation</h2>
        <div class="step">
          <strong>Step 1.1:</strong> Import external Sales Registers and Voucher lists (Tally Prime / CSV / XML).<br/>
          <strong>Step 1.2:</strong> Perform automatic matching, calculate invoice ageing buckets, and resolve any arithmetic discrepancies or missing GST details.
        </div>

        <h2>Stage 2: Soft Recovery Actions & Automated Followups</h2>
        <div class="step">
          <strong>Step 2.1:</strong> Establish a structured communication timeline.<br/>
          <strong>Step 2.2:</strong> Queue custom WhatsApp notifications and professional email reminders.<br/>
          <strong>Step 2.3:</strong> Record debtor feedback, dispute status, and promise-to-pay commitment dates.
        </div>

        <h2>Stage 3: Legal Review & Portal Filings</h2>
        <div class="step">
          <strong>Step 3.1:</strong> Prepare and validate structured data for prospective GST portal reconciliations.<br/>
          <strong>Step 3.2:</strong> Identify MSME eligible cases and execute reviews for MSME Samadhaan (ODR Portal) compliance.
        </div>

        <p style="margin-top: 50px; text-align: center; font-size: 11px; color: #777;">
          CA Debt Recovery Manager System Generated Roadmap Document
        </p>
      </body>
    </html>
  `;
}

export function generateEngagementLetter(client: ClientDocumentInfo): string {
  return `
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 40px; }
          h1 { color: #2C3E50; text-align: center; }
          .warning-box { background-color: #FFF3CD; color: #856404; padding: 15px; border: 1px solid #FFEBAA; margin-bottom: 20px; font-size: 14px; font-weight: bold; border-radius: 4px; }
          .signature-section { margin-top: 50px; display: flex; justify-content: space-between; }
          .sig { border-top: 1px solid #333; width: 200px; text-align: center; padding-top: 5px; margin-top: 40px; }
        </style>
      </head>
      <body>
        ${watermarkHeader}
        <div class="warning-box">
          WARNING: THIS IS A MODEL TEMPLATE ENGAGEMENT LETTER. IT REQUIRES COMPREHENSIVE INDEPENDENT LEGAL AND PROFESSIONAL REVIEW BEFORE PRODUCTION USE.
        </div>

        <h1>LETTER OF ENGAGEMENT</h1>
        <p><strong>To:</strong> ${client.firmName}</p>
        <p><strong>Address:</strong> ${client.address}</p>
        <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>

        <p>Dear Sir/Madam,</p>
        <p>We are pleased to confirm our mutual understanding regarding the professional services we will render to assist you in managing, coordinating, and reconciling outstanding trade invoice amounts from your corporate debtors through our local office management system.</p>

        <h3>1. Scope of Services</h3>
        <p>Our scope of work includes: onboarding corporate ledger exports, executing standard communication plans using WhatsApp/Email reminders, and reviewing documentation completeness for potential MSME ODR (Samadhaan) dispute reviews.</p>

        <h3>2. Standard Disclaimers & Professional Review</h3>
        <p>The client explicitly acknowledges that any legal steps, ODR submissions, or formal legal filings are governed by respective authorities. No automatic legal determinations are made by the software suite, and every potential case must be reviewed by qualified legal experts.</p>

        <p>Please indicate your acceptance of this letter by signing and returning the duplicate copy.</p>

        <div class="signature-section">
          <div>
            <p>For Client Acceptance:</p>
            <div class="sig">Authorized Signatory</div>
          </div>
          <div>
            <p>For Chartered Accountancy Firm:</p>
            <div class="sig">Partner / Proprietor</div>
          </div>
        </div>
      </body>
    </html>
  `;
}

export function generateChecklist(client: ClientDocumentInfo): string {
  return `
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 40px; }
          h1 { color: #2C3E50; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #BDC3C7; padding: 10px; text-align: left; }
          th { background-color: #ECF0F1; }
          .box { width: 15px; height: 15px; border: 1px solid #333; display: inline-block; margin-right: 10px; vertical-align: middle; }
        </style>
      </head>
      <body>
        ${watermarkHeader}
        <h1>Debtor Dispute Filings - Documents Required Checklist</h1>
        <p>Client: <strong>${client.firmName}</strong></p>
        <p>GSTIN: <strong>${client.gstin}</strong></p>

        <p>Please compile the following documents to establish a robust recovery application folder:</p>

        <table>
          <thead>
            <tr>
              <th style="width: 10%;">Status</th>
              <th style="width: 30%;">Document Name</th>
              <th style="width: 60%;">Description / Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><div class="box"></div></td>
              <td>Outstanding Invoices</td>
              <td>Digitally generated trade invoices, with verified GSTIN matching both client and debtor.</td>
            </tr>
            <tr>
              <td><div class="box"></div></td>
              <td>Signed Delivery Challan</td>
              <td>Unconditional proof of physical receipt of goods or services acceptance signed by the debtor.</td>
            </tr>
            <tr>
              <td><div class="box"></div></td>
              <td>Udyam Registration Certificate</td>
              <td>Active registration document proving MSME status at the time of invoice issuance.</td>
            </tr>
            <tr>
              <td><div class="box"></div></td>
              <td>Tally Prime Ledger Statement</td>
              <td>Itemized list showing unpaid invoice total, payments received, and credit notes applied.</td>
            </tr>
            <tr>
              <td><div class="box"></div></td>
              <td>WhatsApp/Email Reminders Log</td>
              <td>Verification that at least three soft reminder communications were issued prior to taking formal action.</td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  `;
}
