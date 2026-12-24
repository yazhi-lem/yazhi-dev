// Compare yazhi-dev's copy of the chat contract fixtures with a local
// yazhi-api checkout, and optionally copy the API's versions over.
//   node scripts/check-chat-contract.mjs <path-to-yazhi-api> [--write]
// Exit 1 when they differ and --write was not given.
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LOCAL = path.join(REPO, "src/lib/chat/contract");
const [apiRepo, flag] = process.argv.slice(2);

if (!apiRepo) {
  console.error("usage: node scripts/check-chat-contract.mjs <path-to-yazhi-api> [--write]");
  process.exit(2);
}
const SOURCE = path.join(path.resolve(apiRepo), "endpoints/contract/fixtures");
if (!existsSync(SOURCE)) {
  console.error(`no fixtures at ${SOURCE}`);
  process.exit(2);
}

const json = (dir) => readdirSync(dir).filter((name) => name.endsWith(".json")).sort();
const theirs = json(SOURCE);
const ours = json(LOCAL);
const drift = [];
for (const name of new Set([...theirs, ...ours])) {
  const a = theirs.includes(name) ? readFileSync(path.join(SOURCE, name), "utf8") : null;
  const b = ours.includes(name) ? readFileSync(path.join(LOCAL, name), "utf8") : null;
  if (a === b) continue;
  drift.push(a === null ? `${name}: only here (removed in yazhi-api)` : b === null ? `${name}: new in yazhi-api` : `${name}: differs`);
  if (flag === "--write" && a !== null) writeFileSync(path.join(LOCAL, name), a);
}

if (!drift.length) {
  console.log(`chat contract: ${theirs.length} fixture(s) match yazhi-api`);
} else {
  for (const line of drift) console.log(line);
  if (flag !== "--write") process.exit(1);
  console.log("copied yazhi-api's fixtures; now run npm run test:chat-bridge");
}
