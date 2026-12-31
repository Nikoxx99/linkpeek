// Copies the GENESIS design system files LinkPeek uses, and checks that nobody edited them here.
//   node scripts/genesis.mjs            check against genesis.lock.json (part of `pnpm check`)
//   node scripts/genesis.mjs <checkout> copy again from a GENESIS checkout and update the lock
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const LOCK = "genesis.lock.json";
const styles = ["genesis", "tokens", "shadcn-base"].map((name) => [
  `src/styles/${name}.css`,
  `src/genesis/${name}.css`,
]);
const components = ["button", "input", "label", "segmented-control", "tabs", "textarea"].map((name) => [
  `src/components/ui/${name}.tsx`,
  `src/components/ui/${name}.tsx`,
]);
const FILES = [...styles, ...components, ["THIRD_PARTY_NOTICES.md", "GENESIS_THIRD_PARTY_NOTICES.md"]];

const read = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const hash = (text) => createHash("sha256").update(text).digest("hex");

const source = process.argv[2];
if (source) {
  const { name, version } = JSON.parse(read(path.join(source, "package.json")));
  const commit = execFileSync("git", ["-C", source, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const files = {};
  for (const [from, to] of FILES) {
    // LinkPeek brings its own typeface, so the one declared by GENESIS is left out.
    const text = read(path.join(source, from)).replace(/@font-face \{[^}]*\}\n\n?/g, "");
    mkdirSync(path.dirname(to), { recursive: true });
    writeFileSync(to, text);
    files[to] = hash(text);
  }
  writeFileSync(LOCK, `${JSON.stringify({ name, version, commit, files }, null, 2)}\n`);
  console.log(`Copied ${FILES.length} files from GENESIS ${version}.`);
} else {
  const { version, files } = JSON.parse(read(LOCK));
  const changed = FILES.map(([, to]) => to).filter((file) => files[file] !== hash(read(file)));
  if (changed.length) {
    console.error(`Edited by hand: ${changed.join(", ")}. Put LinkPeek's own styles in src/app/blood.css.`);
    process.exitCode = 1;
  } else console.log(`GENESIS ${version}: ${FILES.length} files intact.`);
}
