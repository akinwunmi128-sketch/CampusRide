import type { AdminDriverRow, CreateDriverInput, DriverProfile } from "../../types/api";

const STORAGE_KEY = "campusride.driverPayout.v1";

export const SAMPLE_DRIVER_PAYOUT: DriverProfile = {
  id: "driver-demo-1",
  name: "Driver Demo",
  email: "driver@example.com",
  bankName: "GTBank",
  accountNumber: "0123456789",
  accountName: "CampusRide Demo Driver",
};

function normalize(input: { bankName: string; accountNumber: string; accountName: string }) {
  return {
    bankName: input.bankName.trim(),
    accountNumber: input.accountNumber.replace(/\D/g, "").slice(0, 10),
    accountName: input.accountName.trim(),
  };
}

function hasDetails(
  details:
    | { bankName?: string | null; accountNumber?: string | null; accountName?: string | null }
    | null
    | undefined,
): boolean {
  if (!details) return false;
  return Boolean(details.bankName?.trim() && details.accountNumber?.trim() && details.accountName?.trim());
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readStoredPayout(): DriverProfile | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DriverProfile>;
    if (
      typeof parsed.id === "string" &&
      typeof parsed.name === "string" &&
      typeof parsed.email === "string"
    ) {
      return {
        id: parsed.id,
        name: parsed.name,
        email: parsed.email,
        bankName: typeof parsed.bankName === "string" ? parsed.bankName : null,
        accountNumber: typeof parsed.accountNumber === "string" ? parsed.accountNumber : null,
        accountName: typeof parsed.accountName === "string" ? parsed.accountName : null,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function writeStoredPayout(driver: DriverProfile): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(driver));
  } catch {
    // ignore
  }
}

export function seedDemoDriverPayout(): DriverProfile {
  const stored = readStoredPayout();
  if (stored && hasDetails(stored)) return stored;
  // Keep a realistic demo default so the post-pickup modal is testable pre-Convex.
  writeStoredPayout(SAMPLE_DRIVER_PAYOUT);
  return SAMPLE_DRIVER_PAYOUT;
}

export function getDriverPayout(): DriverProfile | null {
  const stored = readStoredPayout();
  if (stored) return stored;
  return seedDemoDriverPayout();
}

export function saveDriverPayoutFromCreateInput(
  input: CreateDriverInput,
  id = "driver-demo-1",
): AdminDriverRow {
  const payout = normalize(input);
  const driver: DriverProfile = {
    id,
    name: input.name.trim(),
    email: input.email.trim(),
    bankName: payout.bankName,
    accountNumber: payout.accountNumber,
    accountName: payout.accountName,
  };
  writeStoredPayout(driver);

  return {
    id,
    name: driver.name,
    email: driver.email,
    phone: input.phone.trim(),
    active: true,
    onTrip: false,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    bankName: driver.bankName ?? null,
    accountNumber: driver.accountNumber ?? null,
    accountName: driver.accountName ?? null,
  };
}

export function clearDriverPayout(): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
