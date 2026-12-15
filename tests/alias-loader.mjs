import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const root = process.cwd();

function resolveAlias(specifier) {
  if (!specifier.startsWith("@/")) return null;
  const base = path.join(root, specifier.slice(2));
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.mjs`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
    path.join(base, "index.js"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return pathToFileURL(c).href;
  }
  return pathToFileURL(`${base}.ts`).href;
}

function resolveExtensionless(specifier, context) {
  // Handle relative/absolute extensionless imports by trying .ts/.tsx/.js
  if (specifier.startsWith(".") || specifier.startsWith("/")) {
    const hasExt = path.extname(specifier) !== "";
    if (hasExt) return null;
    const parent = context.parentURL ? new URL(context.parentURL) : pathToFileURL(path.join(root, "index.js"));
    const base = specifier.startsWith("/")
      ? path.join(root, specifier)
      : path.resolve(path.dirname(parent.pathname.replace(/^\/([A-Za-z]:)/, "$1")), specifier);
    const candidates = [`${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.mjs`, path.join(base, "index.ts")];
    for (const c of candidates) {
      if (fs.existsSync(c) && fs.statSync(c).isFile()) return pathToFileURL(c).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  const mapped = resolveAlias(specifier) || resolveExtensionless(specifier, context);
  if (mapped) return nextResolve(mapped, context);
  return nextResolve(specifier, context);
}
