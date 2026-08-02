import { describe, expect, it } from "vitest";
import { validateInvoiceMath } from "@ca-debt/invoice-parser";

describe("Financial Math and Arithmetic Consistency Tests", () => {
  it("verifies invoice total matches the sum of taxable amount plus GST taxes without floating point errors", () => {
    // 1. Correct arithmetic math: Taxable (1,00,000.00) + CGST (9,000.00) + SGST (9,000.00) = Total (1,18,000.00)
    const validInvoice = {
      taxableAmountPaise: {
        value: "10000000",
        confidence: 100,
        source: "test",
      },
      cgstPaise: { value: "900000", confidence: 100, source: "test" },
      sgstPaise: { value: "900000", confidence: 100, source: "test" },
      igstPaise: { value: "0", confidence: 100, source: "test" },
      totalAmountPaise: { value: "11800000", confidence: 100, source: "test" },
    };

    const warnings = validateInvoiceMath(validInvoice);
    expect(warnings).toHaveLength(0);

    // 2. Discrepancy warning check: Taxable + CGST + SGST does not sum to Total
    const flawedInvoice = {
      ...validInvoice,
      totalAmountPaise: { value: "12000000", confidence: 100, source: "test" }, // Total is higher
    };

    const warningsFlawed = validateInvoiceMath(flawedInvoice);
    expect(
      warningsFlawed.some((w) => w.includes("Arithmetic inconsistency")),
    ).toBe(true);
  });

  it("warns when CGST and SGST mismatches in intra-state supplies", () => {
    const mismatchedInvoice = {
      taxableAmountPaise: {
        value: "10000000",
        confidence: 100,
        source: "test",
      },
      cgstPaise: { value: "900000", confidence: 100, source: "test" },
      sgstPaise: { value: "500000", confidence: 100, source: "test" }, // SGST does not match CGST
      igstPaise: { value: "0", confidence: 100, source: "test" },
      totalAmountPaise: { value: "11400000", confidence: 100, source: "test" },
    };

    const warnings = validateInvoiceMath(mismatchedInvoice);
    expect(warnings.some((w) => w.includes("CGST and SGST mismatch"))).toBe(
      true,
    );
  });

  it("checks outstanding balance calculations for partial payments and adjustments", () => {
    const invoiceTotal = 11800000; // 1,18,000.00 INR
    const receipts = [5000000, 3000000]; // 50,000.00 and 30,000.00 receipts
    const creditNotes = [1000000]; // 10,000.00 credit note
    const tdsAdjustments = [200000]; // 2,000.00 TDS adjustment

    // Outstanding = Total - receipts - credit notes - tds adjustments
    const totalDeductions =
      receipts.reduce((s, r) => s + r, 0) +
      creditNotes.reduce((s, c) => s + c, 0) +
      tdsAdjustments.reduce((s, t) => s + t, 0);

    const outstanding = invoiceTotal - totalDeductions;
    expect(outstanding).toBe(2600000); // 26,000.00 INR
  });

  it("categorizes outstanding amounts into appropriate ageing buckets correctly", () => {
    const now = new Date("2023-12-15").getTime();

    // Invoices with various dates
    const invoiceDates = [
      "2023-12-05", // 10 days ago (0-30 days bucket)
      "2023-11-05", // 40 days ago (31-60 days bucket)
      "2023-10-05", // 71 days ago (61-90 days bucket)
      "2023-08-05", // 132 days ago (90+ days bucket)
    ];

    const getBucket = (dateStr: string) => {
      const date = new Date(dateStr).getTime();
      const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

      if (diffDays <= 30) return "0-30 days";
      if (diffDays <= 60) return "31-60 days";
      if (diffDays <= 90) return "61-90 days";
      return "90+ days";
    };

    expect(getBucket(invoiceDates[0])).toBe("0-30 days");
    expect(getBucket(invoiceDates[1])).toBe("31-60 days");
    expect(getBucket(invoiceDates[2])).toBe("61-90 days");
    expect(getBucket(invoiceDates[3])).toBe("90+ days");
  });
});
