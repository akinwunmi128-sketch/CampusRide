import type { CreateDriverInput } from "@/types/api";
import {
  isValidAccountNumber,
  normalizePayoutDetails,
  sanitizeAccountNumber,
} from "@/lib/validation/driver-payout";

export function validateCreateDriverInput(input: CreateDriverInput): string | null {
  if (input.name.trim().length < 2) return "Enter the driver's full name.";
  if (!input.email.includes("@")) return "Enter a valid email address.";
  if (input.temporaryPassword.length < 6) return "The password must be at least 6 characters.";
  if (input.bankName.trim().length < 2) return "Enter the driver's bank name.";
  const accountNumber = sanitizeAccountNumber(input.accountNumber);
  if (!isValidAccountNumber(accountNumber)) return "Enter a valid 10-digit account number.";
  if (input.accountName.trim().length < 2) return "Enter the account name.";
  return null;
}

export function prepareCreateDriverInput(input: CreateDriverInput): CreateDriverInput {
  const payout = normalizePayoutDetails(input);
  return {
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    temporaryPassword: input.temporaryPassword,
    bankName: payout.bankName,
    accountNumber: payout.accountNumber,
    accountName: payout.accountName,
  };
}
