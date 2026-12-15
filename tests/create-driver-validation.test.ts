import test from "node:test";
import assert from "node:assert/strict";
import { prepareCreateDriverInput, validateCreateDriverInput } from "../lib/validation/create-driver";

const base = {
  name: "  Jane Driver  ",
  email: "  jane@example.com ",
  phone: " 0801 ",
  temporaryPassword: "secret1",
  bankName: "  GTBank  ",
  accountNumber: " 0123 4567 89 ",
  accountName: "  Jane Driver  ",
};

test("prepareCreateDriverInput trims fields and sanitizes account number", () => {
  const prepared = prepareCreateDriverInput(base);
  assert.deepEqual(prepared, {
    name: "Jane Driver",
    email: "jane@example.com",
    phone: "0801",
    temporaryPassword: "secret1",
    bankName: "GTBank",
    accountNumber: "0123456789",
    accountName: "Jane Driver",
  });
});

test("validateCreateDriverInput accepts valid payload and rejects invalid account numbers", () => {
  const prepared = prepareCreateDriverInput(base);
  assert.equal(validateCreateDriverInput(prepared), null);
  assert.equal(validateCreateDriverInput({ ...prepared, accountNumber: "123" }), "Enter a valid 10-digit account number.");
  assert.equal(validateCreateDriverInput({ ...prepared, bankName: "" }), "Enter the driver's bank name.");
  assert.equal(validateCreateDriverInput({ ...prepared, accountName: " " }), "Enter the account name.");
});
