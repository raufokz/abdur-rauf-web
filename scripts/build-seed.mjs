// Writes the import file for Sanity.
//   node scripts/build-seed.mjs            -> ../../studio-portfolio/seed/seed.ndjson (then `npm run seed` there)
//   node scripts/build-seed.mjs --fixture  -> .seed/seed.ndjson, so the site can run without Sanity (SANITY_FIXTURE=1)
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSeed, REPO } from "./seed-data.mjs";

const fixture = process.argv.includes("--fixture");
const web = join(import.meta.dirname, "..");
const out = fixture ? join(web, ".seed", "seed.ndjson") : join(REPO, "..", "studio-portfolio", "seed", "seed.ndjson");

/** Sanity is not there to host the pictures, so copy them next to the site and point at the copy. */
function useLocalImages(key, value) {
  const marker = value?._sanityAsset;
  if (!marker?.startsWith("image@")) return value;
  const file = fileURLToPath(marker.slice("image@".length));
  const name = `${basename(dirname(file))}-${basename(file)}`;
  copyFileSync(file, join(web, "public", "_fixture", name));
  const rest = { ...value };
  delete rest._sanityAsset;
  return { ...rest, asset: { _type: "reference", _ref: `local:/_fixture/${name}` } };
}

if (fixture) mkdirSync(join(web, "public", "_fixture"), { recursive: true });
mkdirSync(dirname(out), { recursive: true });
const docs = buildSeed();
writeFileSync(out, docs.map((doc) => JSON.stringify(doc, fixture ? useLocalImages : undefined)).join("\n") + "\n");
console.log(`${docs.length} documents written to ${out}`);
