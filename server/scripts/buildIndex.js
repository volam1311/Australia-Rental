// Build the semantic search index: embed every rental's text and write
// server/data/embeddings.json (gitignored). Run with `npm run build-index` from server/.
// Re-run whenever the listings change; the API never re-indexes on its own.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import db from "../src/config/database.js";
import { cleanText } from "../src/services/aiService.js";
import { EMBEDDING_DIMS, EMBEDDING_MODEL, embedTexts } from "../src/services/embeddingService.js";
import { getIndexPath } from "../src/services/semanticSearchService.js";

const BATCH_SIZE = 32;
const DESCRIPTION_LIMIT = 1000;
const DECIMALS = 4;

function rentalText(row) {
  const parts = [
    cleanText(row.title, 300),
    [row.suburb, row.state].filter(Boolean).join(", "),
    row.propertyType,
    cleanText(row.description, DESCRIPTION_LIMIT),
    row.amenities ? `Amenities: ${cleanText(row.amenities, 500)}` : "",
  ];
  return parts.filter((part) => part && String(part).trim()).join(". ");
}

function roundVector(vector) {
  const factor = 10 ** DECIMALS;
  return Array.from(vector, (value) => Math.round(value * factor) / factor);
}

async function main() {
  const started = Date.now();
  const rows = await db("data")
    .select("id", "title", "suburb", "state", "propertyType", "description", "amenities")
    .orderBy("id");
  console.log(`Loaded ${rows.length} rentals. Embedding with ${EMBEDDING_MODEL}...`);

  const items = [];
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    const batch = rows.slice(start, start + BATCH_SIZE);
    const vectors = await embedTexts(batch.map(rentalText));
    batch.forEach((row, i) => items.push({ id: row.id, vector: roundVector(vectors[i]) }));
    const done = start + batch.length;
    if (done === rows.length || (done / BATCH_SIZE) % 10 === 0) {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`  ${done}/${rows.length} embedded (${seconds}s)`);
    }
  }

  const indexPath = getIndexPath();
  await mkdir(path.dirname(indexPath), { recursive: true });
  const index = {
    model: EMBEDDING_MODEL,
    dims: EMBEDDING_DIMS,
    builtAt: new Date().toISOString(),
    count: items.length,
    items,
  };
  const json = JSON.stringify(index);
  await writeFile(indexPath, json);
  const sizeMb = (Buffer.byteLength(json) / 1024 / 1024).toFixed(1);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`Wrote ${items.length} vectors to ${indexPath} (${sizeMb} MB) in ${seconds}s.`);
}

try {
  await main();
} catch (error) {
  console.error("Index build failed:", error);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
