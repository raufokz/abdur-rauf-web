// Fails when site copy or seed content breaks the content rules: no em dashes, no unproven claims.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { buildSeed } from "./seed-data.mjs";

const EM_DASH = "—";
const BANNED = [/\bguaranteed\b/i, /#1\b/, /\b100%/];
// Phrases that contain a banned word but say something honest. Add here only after reading the sentence.
const ALLOWED = ["nothing is guaranteed"];

const problems = [];
const check = (where, text) => {
  if (text.includes(EM_DASH)) problems.push(`${where}: em dash`);
  for (const rule of BANNED) {
    if (rule.test(text) && !ALLOWED.some((a) => text.includes(a))) problems.push(`${where}: ${rule} in "${text.slice(0, 120)}"`);
  }
};

const walk = (value, path) => {
  if (typeof value === "string") check(path, value);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`);
};
for (const doc of buildSeed()) walk(doc, doc._id);

const src = join(import.meta.dirname, "..", "src");
const files = (dir) =>
  readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]));
for (const file of files(src).filter((f) => /\.(tsx?|css)$/.test(f))) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    const where = `${relative(src, file)}:${i + 1}`;
    if (line.includes(EM_DASH)) problems.push(`${where}: em dash`);
    // CSS is full of legitimate 100% values.
    else if (!file.endsWith(".css") && /\bguaranteed\b/i.test(line)) problems.push(`${where}: banned claim`);
  });
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Content rules: OK");
