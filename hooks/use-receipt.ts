"use client";

import { useSyncExternalStore } from "react";
import {
  getReceiptServerSnapshot,
  readReceipt,
  subscribeReceipt,
} from "@/lib/device/receipt";
import type { RequestReceipt } from "@/types/api";

/** Live view of the non-sensitive receipt, synced across tabs. */
export function useReceipt(): RequestReceipt | null {
  return useSyncExternalStore(
    subscribeReceipt,
    readReceipt,
    getReceiptServerSnapshot,
  );
}
