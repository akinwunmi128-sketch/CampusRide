export type DriverPayoutDetails = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

export async function copyText(value: string): Promise<boolean> {
  if (!value) return false;

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // fall through to DOM fallback
    }
  }

  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, value.length);

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }

  return ok;
}

export function formatPayoutDetails(details: DriverPayoutDetails): string {
  return `Bank: ${details.bankName}\nAccount number: ${details.accountNumber}\nAccount name: ${details.accountName}`;
}
