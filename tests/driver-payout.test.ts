import test from "node:test";
import assert from "node:assert/strict";
import { isValidAccountNumber, normalizePayoutDetails, sanitizeAccountNumber } from "../lib/validation/driver-payout";

test("sanitizeAccountNumber strips non-digits and caps at 10", () => {
  assert.equal(sanitizeAccountNumber(" 0123 4567 89 99 "), "0123456789");
  assert.equal(sanitizeAccountNumber("ab01-23cd"), "0123");
});

test("isValidAccountNumber accepts 10-digit strings including leading zeros", () => {
  assert.equal(isValidAccountNumber("0123456789"), true);
  assert.equal(isValidAccountNumber("0000000000"), true);
});

test("isValidAccountNumber rejects wrong lengths and non-digits", () => {
  assert.equal(isValidAccountNumber("123456789"), false);
  assert.equal(isValidAccountNumber("12345678901"), false);
  assert.equal(isValidAccountNumber("01234abc89"), false);
  assert.equal(isValidAccountNumber(""), false);
});

test("normalizePayoutDetails trims names and sanitizes account number", () => {
  assert.deepEqual(
    normalizePayoutDetails({
      bankName: "  GTBank  ",
      accountNumber: " 0123 4567 89 ",
      accountName: "  Jane Doe  ",
    }),
    {
      bankName: "GTBank",
      accountNumber: "0123456789",
      accountName: "Jane Doe",
    },
  );
});
