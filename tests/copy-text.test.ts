import test from "node:test";
import assert from "node:assert/strict";

function setupDocument() {
  const doc = {
    body: {
      appendChild<T>(_el: T): T { return _el; },
      removeChild<T>(_el: T): T { return _el; },
    },
    createElement(_tag: string) {
      return {
        value: "",
        style: {} as Record<string, string>,
        setAttribute() {},
        select() {},
        setSelectionRange() {},
      } as unknown as HTMLTextAreaElement;
    },
    execCommand() { return true; },
  } as unknown as Document;
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true });
}

async function loadCopyText(caseName: string) {
  const mod = await import(`../lib/driver-payout.ts?case=${caseName}`);
  return mod.copyText as (value: string) => Promise<boolean>;
}

test("copyText uses navigator.clipboard when available", async () => {
  let copied: string | null = null;
  Object.defineProperty(globalThis, "navigator", {
    value: { clipboard: { async writeText(v: string) { copied = v; } } },
    configurable: true,
  });
  // @ts-expect-error - test cleanup
  delete globalThis.document;
  const copyText = await loadCopyText("1");
  const ok = await copyText("0123456789");
  assert.equal(ok, true);
  assert.equal(copied, "0123456789");
});

test("copyText falls back to execCommand when clipboard write fails", async () => {
  setupDocument();
  Object.defineProperty(globalThis, "navigator", {
    value: { clipboard: { async writeText() { throw new Error("denied"); } } },
    configurable: true,
  });
  const copyText = await loadCopyText("2");
  const ok = await copyText("GTBank");
  assert.equal(ok, true);
});

test("copyText returns false for empty value", async () => {
  Object.defineProperty(globalThis, "navigator", {
    value: { clipboard: { async writeText() {} } },
    configurable: true,
  });
  const copyText = await loadCopyText("3");
  assert.equal(await copyText(""), false);
});
