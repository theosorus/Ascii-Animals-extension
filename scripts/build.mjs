#!/usr/bin/env node
// Packages the extension for each browser: dist/<browser>/ (a folder to load
// unpacked) and dist/ascii-animals-<browser>-v<version>.zip (to upload to a
// store). All browsers run the same page; only the manifest differs, and the
// Firefox and Safari ones are derived from manifest.json.
// Usage: node scripts/build.mjs [chrome] [firefox] [safari]   (no argument: all three)

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
// what the extension needs at runtime: no docs, scripts or README
const FILES = ["newtab.html", "newtab.css", "newtab.js", "icons", "fonts", "LICENSE"];

const without = (list, drop) => list.filter((p) => !drop.includes(p));

const TARGETS = {
  // Chrome, Edge, Brave and the other Chromium browsers take manifest.json as it is.
  chrome: (m) => m,

  // Firefox needs an add-on ID and has no "favicon" permission: it gets the
  // icons from topSites instead.
  firefox: (m) => ({
    ...m,
    permissions: without(m.permissions, ["favicon"]),
    browser_specific_settings: {
      gecko: {
        // Must stay the same once the add-on is published on addons.mozilla.org.
        id: "ascii-animals-new-tab@ascii-animals",
        // First release that understands data_collection_permissions.
        strict_min_version: "140.0",
        // the weather sends the city typed in Tweaks to Open-Meteo, only once the
        // user switches it on; Firefox asks for consent at that moment
        data_collection_permissions: { required: ["none"], optional: ["locationInfo"] },
      },
    },
  }),

  // Safari ignores these, and its packager warns about them: it has no favicon
  // endpoint and neither the topSites nor the search API, so newtab.js hides the
  // shortcut tiles and searches with Google. It still needs the result wrapped
  // in a macOS app with Xcode (see the Safari section of README.md).
  safari: (m) => ({ ...m, permissions: without(m.permissions, ["favicon", "search", "topSites"]) }),
};

const asked = process.argv.slice(2);
const unknown = asked.filter((t) => !(t in TARGETS));
if (unknown.length) {
  console.error(`Unknown browser: ${unknown.join(", ")}. Use ${Object.keys(TARGETS).join(", ")}, or nothing for all.`);
  process.exit(1);
}

const source = readFileSync(join(root, "manifest.json"), "utf8");
const manifest = JSON.parse(source);

for (const target of asked.length ? asked : Object.keys(TARGETS)) {
  const out = join(dist, target);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of FILES) cpSync(join(root, f), join(out, f), { recursive: true });
  const m = TARGETS[target](structuredClone(manifest));
  // an unchanged manifest is copied as it is written in the repository
  const same = JSON.stringify(m) === JSON.stringify(manifest);
  writeFileSync(join(out, "manifest.json"), same ? source : `${JSON.stringify(m, null, 2)}\n`);

  const zip = join(dist, `ascii-animals-${target}-v${m.version}.zip`);
  rmSync(zip, { force: true });
  try {
    execFileSync("zip", ["-qrX", zip, ".", "-x", ".*", "*/.*"], { cwd: out, stdio: "inherit" });
    console.log(`${target}: ${relative(root, out)}/ and ${relative(root, zip)}`);
  } catch {
    console.log(`${target}: ${relative(root, out)}/ (no zip command found: zip its contents to get a package)`);
  }
}
