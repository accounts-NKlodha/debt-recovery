import crypto from "crypto";
import { XMLParser } from "fast-xml-parser";

export interface ExtractedField {
  value: string;
  normalizedValue?: string;
  confidence: number; // 0 to 100
  originalValue?: string;
  source: string;
}

export interface ExtractedInvoice {
  invoiceNumber?: ExtractedField;
  invoiceDate?: ExtractedField;
  dueDate?: ExtractedField;
  supplierName?: ExtractedField;
  supplierGstin?: ExtractedField;
  buyerName?: ExtractedField;
  buyerGstin?: ExtractedField;
  taxableAmountPaise?: ExtractedField;
  cgstPaise?: ExtractedField;
  sgstPaise?: ExtractedField;
  igstPaise?: ExtractedField;
  totalAmountPaise?: ExtractedField;
  outstandingAmountPaise?: ExtractedField;
}

export interface ParserResult {
  extracted: ExtractedInvoice;
  warnings: string[];
  overallConfidence: number; // 0 to 100
}

// 1. Calculate SHA-256 hash of file content
export function calculateSHA256(content: Buffer | string): string {
  const hash = crypto.createHash("sha256");
  hash.update(content);
  return hash.digest("hex");
}

// 2. CSV Parser with customizable column alias resolver
export function parseInvoiceCSV(
  csvText: string,
  aliases: Record<string, string> = {},
): ExtractedInvoice[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const results: ExtractedInvoice[] = [];

  // Helper to find header based on alias or direct matches
  const findColumnIndex = (target: string): number => {
    const cleanTarget = target.toLowerCase();
    // Check aliases first
    if (aliases[target]) {
      const aliasIndex = headers.indexOf(aliases[target].toLowerCase());
      if (aliasIndex !== -1) return aliasIndex;
    }
    // Check common fallbacks
    const candidates = [
      cleanTarget,
      cleanTarget.replace(/paise|amount/g, ""),
      cleanTarget.replace(/[^a-z0-9]/g, ""),
    ];
    for (const cand of candidates) {
      const idx = headers.findIndex(
        (h) => h.includes(cand) || cand.includes(h),
      );
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const invoiceNumberIdx = findColumnIndex("invoiceNumber");
  const invoiceDateIdx = findColumnIndex("invoiceDate");
  const dueDateIdx = findColumnIndex("dueDate");
  const supplierNameIdx = findColumnIndex("supplierName");
  const supplierGstinIdx = findColumnIndex("supplierGstin");
  const buyerNameIdx = findColumnIndex("buyerName");
  const buyerGstinIdx = findColumnIndex("buyerGstin");
  const taxableIdx = findColumnIndex("taxableAmountPaise");
  const cgstIdx = findColumnIndex("cgstPaise");
  const sgstIdx = findColumnIndex("sgstPaise");
  const igstIdx = findColumnIndex("igstPaise");
  const totalIdx = findColumnIndex("totalAmountPaise");

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    if (cols.length < headers.length) continue;

    const ext: ExtractedInvoice = {};

    const getField = (
      idx: number,
      fieldName: string,
      defaultVal: string = "",
    ): ExtractedField | undefined => {
      if (idx === -1 || idx >= cols.length) {
        if (defaultVal) {
          return { value: defaultVal, confidence: 50, source: "csv-default" };
        }
        return undefined;
      }
      return { value: cols[idx], confidence: 100, source: "csv" };
    };

    const invNum = getField(invoiceNumberIdx, "invoiceNumber");
    if (invNum) ext.invoiceNumber = invNum;

    const invDate = getField(invoiceDateIdx, "invoiceDate");
    if (invDate) ext.invoiceDate = invDate;

    const dueD = getField(dueDateIdx, "dueDate");
    if (dueD) ext.dueDate = dueD;

    const sName = getField(supplierNameIdx, "supplierName");
    if (sName) ext.supplierName = sName;

    const sGstin = getField(supplierGstinIdx, "supplierGstin");
    if (sGstin) ext.supplierGstin = sGstin;

    const bName = getField(buyerNameIdx, "buyerName");
    if (bName) ext.buyerName = bName;

    const bGstin = getField(buyerGstinIdx, "buyerGstin");
    if (bGstin) ext.buyerGstin = bGstin;

    const tax = getField(taxableIdx, "taxableAmountPaise");
    if (tax) ext.taxableAmountPaise = tax;

    const cgst = getField(cgstIdx, "cgstPaise", "0");
    if (cgst) ext.cgstPaise = cgst;

    const sgst = getField(sgstIdx, "sgstPaise", "0");
    if (sgst) ext.sgstPaise = sgst;

    const igst = getField(igstIdx, "igstPaise", "0");
    if (igst) ext.igstPaise = igst;

    const total = getField(totalIdx, "totalAmountPaise");
    if (total) ext.totalAmountPaise = total;

    // Outstanding defaults to total if not present
    ext.outstandingAmountPaise = total
      ? { ...total, source: "csv-derived" }
      : undefined;

    results.push(ext);
  }

  return results;
}

// 3. XML Parser for Tally XML sales voucher
export function parseInvoiceXML(xmlText: string): ExtractedInvoice[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  });
  const jsonObj = parser.parse(xmlText);
  const results: ExtractedInvoice[] = [];

  // Navigate through Tally XML structure (often TALLYMESSAGE/VOUCHER)
  const findVouchers = (obj: any): any[] => {
    if (!obj) return [];
    if (Array.isArray(obj)) return obj;
    let list: any[] = [];
    if (obj.TALLYMESSAGE) {
      const tm = obj.TALLYMESSAGE;
      if (Array.isArray(tm)) {
        for (const msg of tm) {
          if (msg.VOUCHER) list.push(msg.VOUCHER);
        }
      } else if (tm.VOUCHER) {
        if (Array.isArray(tm.VOUCHER)) {
          list = list.concat(tm.VOUCHER);
        } else {
          list.push(tm.VOUCHER);
        }
      }
    } else if (obj.VOUCHER) {
      if (Array.isArray(obj.VOUCHER)) {
        list = list.concat(obj.VOUCHER);
      } else {
        list.push(obj.VOUCHER);
      }
    }
    return list;
  };

  const vouchers = findVouchers(jsonObj);

  for (const v of vouchers) {
    // Extract fields based on typical Tally schema
    const ext: ExtractedInvoice = {};

    const invoiceNumber = v.VOUCHERNUMBER || v.REFERENCE || "";
    if (invoiceNumber) {
      ext.invoiceNumber = {
        value: String(invoiceNumber),
        confidence: 100,
        source: "tally-xml",
      };
    }

    const dateStr = v.DATE || v.VOUCHERDATE || "";
    if (dateStr) {
      // Tally date format is often YYYYMMDD
      let formattedDate = String(dateStr);
      if (/^\d{8}$/.test(formattedDate)) {
        formattedDate = `${formattedDate.substring(0, 4)}-${formattedDate.substring(4, 6)}-${formattedDate.substring(6, 8)}`;
      }
      ext.invoiceDate = {
        value: formattedDate,
        confidence: 95,
        source: "tally-xml",
      };
      ext.dueDate = {
        value: formattedDate,
        confidence: 80,
        source: "tally-xml-derived",
      }; // default to invoice date if not found
    }

    const partyName = v.PARTYNAME || v.PARTYLEDGERNAME || "";
    if (partyName) {
      ext.buyerName = {
        value: String(partyName),
        confidence: 95,
        source: "tally-xml",
      };
    }

    // Amount fields
    // Often represented as negative numbers in Tally XML or nested tags
    const findAmount = (objVal: any): number => {
      if (!objVal) return 0;
      if (typeof objVal === "number") return Math.round(Math.abs(objVal) * 100);
      if (typeof objVal === "string") {
        const parsed = parseFloat(objVal.replace(/[^\d.-]/g, ""));
        return isNaN(parsed) ? 0 : Math.round(Math.abs(parsed) * 100);
      }
      if (objVal["#text"]) {
        return findAmount(objVal["#text"]);
      }
      return 0;
    };

    // Extracting total amount from ledger entries
    let totalAmt = 0;
    let taxableAmt = 0;
    let cgstAmt = 0;
    let sgstAmt = 0;
    let igstAmt = 0;

    const ledgers = v["ALLLEDGERENTRIES.LIST"] || v["LEDGERENTRIES.LIST"] || [];
    const ledgerList = Array.isArray(ledgers) ? ledgers : [ledgers];

    for (const ledger of ledgerList) {
      const ledgerName = (ledger.LEDGERNAME || "").toLowerCase();
      const amt = findAmount(ledger.AMOUNT);

      // In Tally, the main ledger party entry represents the total invoice amount
      if (ledgerName === (partyName || "").toLowerCase()) {
        totalAmt = amt;
      } else if (ledgerName.includes("cgst")) {
        cgstAmt = amt;
      } else if (ledgerName.includes("sgst") || ledgerName.includes("utgst")) {
        sgstAmt = amt;
      } else if (ledgerName.includes("igst")) {
        igstAmt = amt;
      } else if (
        ledgerName.includes("sales") ||
        ledgerName.includes("revenue") ||
        ledgerName.includes("income")
      ) {
        taxableAmt = amt;
      }
    }

    // Fallback if not mapped correctly
    if (totalAmt === 0 && v.AMOUNT) {
      totalAmt = findAmount(v.AMOUNT);
    }
    if (taxableAmt === 0) {
      taxableAmt = totalAmt - (cgstAmt + sgstAmt + igstAmt);
    }

    if (totalAmt) {
      ext.totalAmountPaise = {
        value: String(totalAmt),
        confidence: 95,
        source: "tally-xml",
      };
      ext.outstandingAmountPaise = {
        value: String(totalAmt),
        confidence: 95,
        source: "tally-xml",
      };
    }
    if (taxableAmt) {
      ext.taxableAmountPaise = {
        value: String(taxableAmt),
        confidence: 90,
        source: "tally-xml",
      };
    }
    if (cgstAmt) {
      ext.cgstPaise = {
        value: String(cgstAmt),
        confidence: 95,
        source: "tally-xml",
      };
    }
    if (sgstAmt) {
      ext.sgstPaise = {
        value: String(sgstAmt),
        confidence: 95,
        source: "tally-xml",
      };
    }
    if (igstAmt) {
      ext.igstPaise = {
        value: String(igstAmt),
        confidence: 95,
        source: "tally-xml",
      };
    }

    // GSTIN extraction from ledger fields
    const buyerGst = v.PARTYGSTIN || v.GSTIN || "";
    if (buyerGst) {
      ext.buyerGstin = {
        value: String(buyerGst),
        confidence: 98,
        source: "tally-xml",
      };
    }

    results.push(ext);
  }

  return results;
}

// 4. Parse exported invoice PDF text (where fields are detectable in plain text layout)
export function parseInvoicePDFText(pdfText: string): ExtractedInvoice {
  const ext: ExtractedInvoice = {};

  const lines = pdfText.split(/\r?\n/).map((l) => l.trim());

  // Search regexes
  const invoiceNumRegex =
    /(?:invoice|inv|bill)(?:\s+no|\s+number)?[#\s:]+([A-Za-z0-9-/]+)/i;
  const dateRegex =
    /(?:invoice|inv|bill)?\s*date\s*[:\s]+([0-9-]{10}|[0-9/]{10}|[0-9]{2}-[A-Za-z]{3}-[0-9]{4})/i;
  const gstinRegex =
    /\b\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}\b/gi;
  const totalAmountRegex =
    /(?:total|grand\s+total|net\s+payable|amount\s+due)\s*[:\s]*[Rs.\s]*([\d,]+\.?\d*)/i;

  let invoiceNumberFound = "";
  let dateFound = "";
  const gstins: string[] = [];
  let totalFound = 0;

  for (const line of lines) {
    if (!invoiceNumberFound) {
      const match = line.match(invoiceNumRegex);
      if (match) invoiceNumberFound = match[1];
    }
    if (!dateFound) {
      const match = line.match(dateRegex);
      if (match) dateFound = match[1];
    }
    const gstMatches = line.match(gstinRegex);
    if (gstMatches) {
      for (const gst of gstMatches) {
        if (!gstins.includes(gst)) gstins.push(gst);
      }
    }
    if (totalFound === 0) {
      const match = line.match(totalAmountRegex);
      if (match) {
        const val = parseFloat(match[1].replace(/,/g, ""));
        if (!isNaN(val)) totalFound = Math.round(val * 100);
      }
    }
  }

  if (invoiceNumberFound) {
    ext.invoiceNumber = {
      value: invoiceNumberFound,
      confidence: 90,
      source: "pdf-text",
    };
  }
  if (dateFound) {
    ext.invoiceDate = { value: dateFound, confidence: 85, source: "pdf-text" };
    ext.dueDate = {
      value: dateFound,
      confidence: 75,
      source: "pdf-text-derived",
    };
  }
  if (gstins.length > 0) {
    // Standard rule: first GSTIN is usually the supplier (client), second is the buyer (debtor)
    ext.supplierGstin = {
      value: gstins[0],
      confidence: 85,
      source: "pdf-text",
    };
    if (gstins.length > 1) {
      ext.buyerGstin = { value: gstins[1], confidence: 85, source: "pdf-text" };
    }
  }
  if (totalFound > 0) {
    ext.totalAmountPaise = {
      value: String(totalFound),
      confidence: 85,
      source: "pdf-text",
    };
    ext.outstandingAmountPaise = {
      value: String(totalFound),
      confidence: 85,
      source: "pdf-text",
    };
    // Estimate taxable amount as 84% of total (fallback)
    ext.taxableAmountPaise = {
      value: String(Math.round(totalFound * 0.84)),
      confidence: 60,
      source: "pdf-text-estimated",
    };
  }

  return ext;
}

// 5. Calculate field-wise & overall confidence scores
export function evaluateConfidence(
  extracted: ExtractedInvoice,
  expectedGstins?: { supplierGstin?: string; buyerGstin?: string },
): ParserResult {
  const warnings: string[] = [];
  let scoreSum = 0;
  let scoreCount = 0;

  const checkField = (
    field: ExtractedField | undefined,
    fieldName: string,
    weight = 1,
  ): number => {
    scoreCount += weight;
    if (!field || !field.value) {
      warnings.push(`Missing critical field: ${fieldName}`);
      return 0; // 0 confidence
    }
    scoreSum += field.confidence * weight;
    return field.confidence;
  };

  checkField(extracted.invoiceNumber, "Invoice Number", 2);
  checkField(extracted.invoiceDate, "Invoice Date", 1.5);
  checkField(extracted.totalAmountPaise, "Total Amount", 2);
  checkField(extracted.taxableAmountPaise, "Taxable Amount", 1);

  // GSTIN verification and weight calculation
  if (extracted.supplierGstin) {
    let conf = extracted.supplierGstin.confidence;
    if (
      expectedGstins?.supplierGstin &&
      extracted.supplierGstin.value !== expectedGstins.supplierGstin
    ) {
      conf = Math.max(0, conf - 40);
      warnings.push(
        `Extracted supplier GSTIN (${extracted.supplierGstin.value}) does not match client GSTIN (${expectedGstins.supplierGstin})`,
      );
    }
    scoreSum += conf;
    scoreCount += 1;
  } else {
    warnings.push("Missing supplier GSTIN");
    scoreCount += 1;
  }

  if (extracted.buyerGstin) {
    let conf = extracted.buyerGstin.confidence;
    if (
      expectedGstins?.buyerGstin &&
      extracted.buyerGstin.value !== expectedGstins.buyerGstin
    ) {
      conf = Math.max(0, conf - 40);
      warnings.push(
        `Extracted buyer GSTIN (${extracted.buyerGstin.value}) does not match debtor GSTIN (${expectedGstins.buyerGstin})`,
      );
    }
    scoreSum += conf;
    scoreCount += 1;
  } else {
    warnings.push("Missing buyer GSTIN");
    scoreCount += 1;
  }

  const overallConfidence =
    scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0;

  // Add validation warnings
  const warningsMath = validateInvoiceMath(extracted);
  warnings.push(...warningsMath);

  return {
    extracted,
    warnings,
    overallConfidence,
  };
}

// 6. Validate math consistency
export function validateInvoiceMath(extracted: ExtractedInvoice): string[] {
  const warnings: string[] = [];

  const taxable = parseInt(extracted.taxableAmountPaise?.value || "0", 10);
  const cgst = parseInt(extracted.cgstPaise?.value || "0", 10);
  const sgst = parseInt(extracted.sgstPaise?.value || "0", 10);
  const igst = parseInt(extracted.igstPaise?.value || "0", 10);
  const total = parseInt(extracted.totalAmountPaise?.value || "0", 10);

  if (isNaN(total) || total <= 0) {
    warnings.push("Total amount must be greater than zero");
    return warnings;
  }

  // Arithmetic validation
  const calculatedTotal = taxable + cgst + sgst + igst;
  // Account for minor rounding (e.g. within 100 paise / 1 INR)
  const difference = Math.abs(calculatedTotal - total);
  if (difference > 100) {
    warnings.push(
      `Arithmetic inconsistency: Taxable (${(taxable / 100).toFixed(2)}) + Taxes (${((cgst + sgst + igst) / 100).toFixed(2)}) = ${(calculatedTotal / 100).toFixed(2)}, which does not match total amount (${(total / 100).toFixed(2)})`,
    );
  }

  // GST consistency validation (CGST must equal SGST in standard situations)
  if (cgst > 0 && sgst > 0 && Math.abs(cgst - sgst) > 10) {
    warnings.push(
      "CGST and SGST mismatch. In intra-state supplies, CGST must equal SGST.",
    );
  }

  if (cgst > 0 && igst > 0) {
    warnings.push(
      "Both CGST and IGST are populated. This is typically a tax structure anomaly.",
    );
  }

  // Check invoice date
  if (extracted.invoiceDate?.value) {
    const invDate = new Date(extracted.invoiceDate.value);
    if (!isNaN(invDate.getTime())) {
      if (invDate > new Date()) {
        warnings.push("Invoice date is in the future.");
      }
    } else {
      warnings.push("Invoice date is invalid or unrecognized format.");
    }
  }

  return warnings;
}
