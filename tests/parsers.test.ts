import { describe, expect, it } from "vitest";
import {
  parseInvoiceCSV,
  parseInvoiceXML,
  parseInvoicePDFText,
  evaluateConfidence,
  calculateSHA256,
} from "@ca-debt/invoice-parser";

describe("Invoice Parser and Confidence Engine Tests", () => {
  it("parses representative Tally CSV ledger statements using configurable aliases", () => {
    const csvContent = `BillNo,Date,AmountPaise
INV-CSV-001,2023-11-01,1500000
INV-CSV-002,2023-11-02,2400000`;

    // Map "BillNo" to "invoiceNumber" alias, and "AmountPaise" to "totalAmountPaise"
    const aliases = {
      invoiceNumber: "BillNo",
      totalAmountPaise: "AmountPaise",
    };

    const parsed = parseInvoiceCSV(csvContent, aliases);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].invoiceNumber?.value).toBe("INV-CSV-001");
    expect(parsed[0].totalAmountPaise?.value).toBe("1500000");
  });

  it("parses typical Tally XML vouchers with nested ledger entry list metadata", () => {
    const xmlContent = `
      <TALLYMESSAGE>
        <VOUCHER>
          <VOUCHERNUMBER>INV-XML-999</VOUCHERNUMBER>
          <DATE>20231115</DATE>
          <PARTYNAME>Classic Traders</PARTYNAME>
          <PARTYGSTIN>27PQRST5678Q1Z4</PARTYGSTIN>
          <AMOUNT>-236000.00</AMOUNT>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>Classic Traders</LEDGERNAME>
            <AMOUNT>-236000.00</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>CGST Ledger</LEDGERNAME>
            <AMOUNT>18000.00</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
        </VOUCHER>
      </TALLYMESSAGE>
    `;

    const parsed = parseInvoiceXML(xmlContent);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].invoiceNumber?.value).toBe("INV-XML-999");
    expect(parsed[0].invoiceDate?.value).toBe("2023-11-15");
    expect(parsed[0].buyerName?.value).toBe("Classic Traders");
    // totalAmount should be evaluated from -236000.00 to positive paise: 23600000
    expect(parsed[0].totalAmountPaise?.value).toBe("23600000");
  });

  it("extracts details from plain-text PDF content layout stream", () => {
    const pdfText = `
      TAX INVOICE
      Apex Solutions Private Limited
      GSTIN: 27ABCDE1234F1Z5

      Invoice No: INV-PDF-007
      Invoice Date: 12-Nov-2023

      Buyer: Swift Logistics
      Buyer GSTIN: 27ZABCD3456S1Z7

      Grand Total: Rs. 1,18,000.50
    `;

    const extracted = parseInvoicePDFText(pdfText);
    expect(extracted.invoiceNumber?.value).toBe("INV-PDF-007");
    expect(extracted.supplierGstin?.value).toBe("27ABCDE1234F1Z5");
    expect(extracted.buyerGstin?.value).toBe("27ZABCD3456S1Z7");
    expect(extracted.totalAmountPaise?.value).toBe("11800050"); // Rs. 1,18,000.50 * 100
  });

  it("calculates file hashes correctly to support duplicate upload checks", () => {
    const file1 = "Invoice Content Alpha";
    const file2 = "Invoice Content Alpha";
    const file3 = "Invoice Content Beta";

    const hash1 = calculateSHA256(file1);
    const hash2 = calculateSHA256(file2);
    const hash3 = calculateSHA256(file3);

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
  });

  it("grades extracted fields into confidence levels (Green, Amber, Red)", () => {
    // Green: Perfect fields
    const greenInvoice = {
      invoiceNumber: { value: "INV-123", confidence: 100, source: "test" },
      invoiceDate: { value: "2023-11-01", confidence: 100, source: "test" },
      totalAmountPaise: { value: "100000", confidence: 98, source: "test" },
      taxableAmountPaise: { value: "100000", confidence: 95, source: "test" },
      supplierGstin: {
        value: "27ABCDE1234F1Z5",
        confidence: 98,
        source: "test",
      },
      buyerGstin: { value: "27ZABCD3456S1Z7", confidence: 98, source: "test" },
    };

    const resGreen = evaluateConfidence(greenInvoice, {
      supplierGstin: "27ABCDE1234F1Z5",
      buyerGstin: "27ZABCD3456S1Z7",
    });
    expect(resGreen.overallConfidence).toBeGreaterThanOrEqual(95);

    // Amber / Red: Missing crucial fields
    const flawedInvoice = {
      invoiceNumber: { value: "INV-123", confidence: 100, source: "test" },
      totalAmountPaise: { value: "100000", confidence: 50, source: "test" },
    };
    const resFlawed = evaluateConfidence(flawedInvoice);
    expect(resFlawed.overallConfidence).toBeLessThan(75);
    expect(
      resFlawed.warnings.some((w) => w.includes("Missing critical field")),
    ).toBe(true);
  });
});
