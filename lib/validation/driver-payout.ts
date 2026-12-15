export const ACCOUNT_NUMBER_LENGTH = 10;

export function sanitizeAccountNumber(value: string): string {
  return value.replace(/\D/g, "").slice(0, ACCOUNT_NUMBER_LENGTH);
}

export function isValidAccountNumber(value: string): boolean {
  return /^\d{10}$/.test(value);
}

export function normalizePayoutDetails(input: {
  bankName: string;
  accountNumber: string;
  accountName: string;
}): { bankName: string; accountNumber: string; accountName: string } {
  return {
    bankName: input.bankName.trim(),
    accountNumber: sanitizeAccountNumber(input.accountNumber),
    accountName: input.accountName.trim(),
  };
}

export function hasPayoutDetails(
  details:
    | { bankName?: string | null; accountNumber?: string | null; accountName?: string | null }
    | null
    | undefined,
): details is { bankName: string; accountNumber: string; accountName: string } {
  if (!details) return false;
  const bankName = details.bankName?.trim() ?? "";
  const accountNumber = details.accountNumber?.trim() ?? "";
  const accountName = details.accountName?.trim() ?? "";
  return bankName.length > 0 && accountNumber.length > 0 && accountName.length > 0;
}
