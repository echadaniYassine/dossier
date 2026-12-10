// Fails (exit code 1) if en.json and fr.json don't have exactly the same keys,
// or if any value is empty. Runs automatically before every `npm run build`.
import { readFileSync } from "node:fs";

const dir = new URL("../src/i18n/dictionaries/", import.meta.url);
const load = (name) => JSON.parse(readFileSync(new URL(`${name}.json`, dir), "utf8"));

function flatten(obj, prefix = "") {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value && typeof value === "object" ? flatten(value, path) : [[path, value]];
  });
}

const en = new Map(flatten(load("en")));
const fr = new Map(flatten(load("fr")));
const problems = [];

for (const key of en.keys()) if (!fr.has(key)) problems.push(`missing in fr.json: ${key}`);
for (const key of fr.keys()) if (!en.has(key)) problems.push(`missing in en.json: ${key}`);
for (const [name, dict] of [["en", en], ["fr", fr]]) {
  for (const [key, value] of dict) {
    if (typeof value !== "string" || value.trim() === "") problems.push(`empty in ${name}.json: ${key}`);
  }
}

if (problems.length) {
  console.error(`Dictionary check failed:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`Dictionaries OK: ${en.size} keys in en and fr.`);