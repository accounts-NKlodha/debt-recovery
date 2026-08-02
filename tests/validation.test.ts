import { describe, expect, it } from "vitest";
import {
  IndianMobileRegex,
  GstinRegex,
  UdyamRegex,
  ClientSchema,
} from "@ca-debt/shared";

describe("Input Format Validation Tests", () => {
  it("validates standard Indian GSTIN strings correctly", () => {
    const validGstin = "27ABCDE1234F1Z5";
    const invalidGstin = "12345GSTIN999";

    expect(GstinRegex.test(validGstin)).toBe(true);
    expect(GstinRegex.test(invalidGstin)).toBe(false);
  });

  it("validates Indian mobile numbers with +91 prefix and spaces", () => {
    const valid1 = "+919876543210";
    const valid2 = "+91 9123456789";
    const invalid1 = "9876543210"; // missing +91
    const invalid2 = "+9145678"; // too short

    expect(IndianMobileRegex.test(valid1)).toBe(true);
    expect(IndianMobileRegex.test(valid2)).toBe(true);
    expect(IndianMobileRegex.test(invalid1)).toBe(false);
    expect(IndianMobileRegex.test(invalid2)).toBe(false);
  });

  it("validates Udyam Registration Number syntax", () => {
    const valid = "UDYAM-MH-12-0012345";
    const invalid = "UDYAM-12345";

    expect(UdyamRegex.test(valid)).toBe(true);
    expect(UdyamRegex.test(invalid)).toBe(false);
  });

  it("validates ClientSchema Zod validation model rules", () => {
    const validData = {
      firmName: "Acme Enterprises",
      email: "info@acme.com",
      mobile: "+919876543210",
      gstin: "27ABCDE1234F1Z5",
      udyamNumber: "UDYAM-MH-12-0012345",
      address: "123, Park Street, Pune",
      assignedManager: "Mr. Dave",
      status: "active",
    };

    const result = ClientSchema.safeParse(validData);
    expect(result.success).toBe(true);

    const invalidData = { ...validData, mobile: "9876543210" };
    const result2 = ClientSchema.safeParse(invalidData);
    expect(result2.success).toBe(false);
  });
});
