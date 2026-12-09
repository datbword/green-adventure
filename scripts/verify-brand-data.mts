import { readdirSync, readFileSync } from "node:fs";
import { buildPartNumber, getActiveFields } from "/home/team/shared/site/src/utils/part-builder.ts";
import { decodePartNumber } from "/home/team/shared/site/src/utils/part-decoder.ts";

const DATA = "/home/team/shared/data";
const files: Record<string, any> = {};
for (const f of readdirSync(DATA)) {
  if (!f.endsWith(".json")) continue;
  try {
    const d = JSON.parse(readFileSync(`${DATA}/${f}`, "utf8"));
    if (d && Array.isArray(d.products) && d.products.length) files[f.replace(/\.json$/, "")] = d;
  } catch { /* skip non-data json */ }
}

const BRAND = process.env.BRAND ?? "schlage";
const schlage = files[BRAND];
let examples = 0, rtFail = 0, decodeFail = 0, noExample = 0, fieldFail = 0;
const problems: string[] = [];

for (const product of schlage.products) {
  // field-order check
  const patternFields = [...product.partNumberPattern.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  const active: string[] = getActiveFields(product);
  for (const pf of patternFields) {
    const bare = pf.replace(/Code$/, "");
    if (!active.includes(pf) && !active.includes(bare)) {
      fieldFail++;
      problems.push(`FIELD ${product.series}: ${pf} not in getActiveFields (${active.join(",")})`);
    }
  }
  const ex: string[] = product.examples ?? [];
  if (!ex.length) { noExample++; continue; }
  for (const example of ex) {
    examples++;
    const segs = product.partNumberPattern.trim().split(/\s+/);
    const toks = example.trim().split(/\s+/);
    if (segs.length !== toks.length) {
      rtFail++;
      problems.push(`RT ${product.series}: "${example}" token count ${toks.length} != pattern ${segs.length}`);
      continue;
    }
    const options: Record<string, any> = {};
    let ok = true;
    for (let i = 0; i < segs.length; i++) {
      const m = segs[i].match(/^\{(\w+)\}$/);
      if (!m) {
        if (segs[i] !== toks[i]) { ok = false; problems.push(`RT ${product.series}: literal "${segs[i]}" != "${toks[i]}"`); }
        continue;
      }
      const key = m[1].replace(/Code$/, "");
      const list = product.options[key] ?? [];
      const opt = list.find((o: any) => o.code === toks[i]);
      if (!opt) { ok = false; problems.push(`RT ${product.series}: code "${toks[i]}" not in options.${key}`); }
      else options[key] = opt;
    }
    if (!ok) { rtFail++; continue; }
    const built = buildPartNumber({ manufacturerId: BRAND, manufacturerName: files[BRAND].manufacturer, series: product, pins: null, options }, product);
    if (built !== example) {
      rtFail++;
      problems.push(`RT ${product.series}: built "${built}" != example "${example}"`);
      continue;
    }
    const dec = decodePartNumber(example, files);
    if (!dec || !new RegExp(files[BRAND].manufacturer, "i").test(dec.manufacturerName) || dec.series !== product.series) {
      decodeFail++;
      problems.push(`DECODE ${product.series}: "${example}" -> ${dec ? `${dec.manufacturerName} / ${dec.series}` : "null"}`);
    }
  }
}

console.log(`${BRAND} products: ${schlage.products.length}`);
console.log(`examples checked: ${examples}, round-trip failures: ${rtFail}, decode failures: ${decodeFail}, products with no example: ${noExample}, field-order failures: ${fieldFail}`);
for (const p of problems) console.log("  " + p);
