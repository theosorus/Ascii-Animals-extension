#!/usr/bin/env node
// Builds the Firefox version of the extension into dist/firefox/ and zips it.
// Chromium browsers load the repository root as is; Firefox needs an add-on ID
// and no Chromium-only permission, so its manifest is derived from manifest.json.
// Usage: node scripts/build-firefox.mjs

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const out = join(dist, "firefox");
const FILES = ["newtab.html", "newtab.css", "newtab.js", "icons", "fonts", "LICENSE"];

const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));

// "favicon" only exists in Chromium. Firefox gets the icons from topSites.
manifest.permissions = manifest.permissions.filter((p) => p !== "favicon");
manifest.browser_specific_settings = {
  gecko: {
    // Must stay the same once the add-on is published on addons.mozilla.org.
    id: "ascii-animals-new-tab@ascii-animals",
    // First release that understands data_collection_permissions.
    strict_min_version: "140.0",
    data_collection_permissions: { required: ["none"] },
  },
};

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of FILES) cpSync(join(root, f), join(out, f), { recursive: true });
writeFileSync(join(out, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Built ${relative(root, out)}/`);

const zip = join(dist, `ascii-animals-firefox-v${manifest.version}.zip`);
rmSync(zip, { force: true });
try {
  execFileSync("zip", ["-qrX", zip, ".", "-x", ".*", "*/.*"], { cwd: out, stdio: "inherit" });
  console.log(`Packed ${relative(root, zip)}`);
} catch {
  console.log(`No zip command found: zip the contents of ${relative(root, out)}/ to get a package.`);
}
