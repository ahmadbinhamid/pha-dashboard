// scripts/reindexProducts.js
// Rebuilds the Typesense `products` collection from every product in Mongo.

require("dotenv").config();

const mongoose = require("mongoose");
const config = require("../src/config");
const { countAllProducts, streamAllProductsForIndexing } = require("../src/services/product.service");
const { ensureProductsCollection } = require("../src/services/search/product.search.schema");
const { indexProduct } = require("../src/services/search/product.search.service");

const BATCH_SIZE = 200;

/** Indexes products from a cursor in parallel batches of BATCH_SIZE. */
async function indexInBatches(cursor, onBatch) {
  let batch = [];
  for (let product = await cursor.next(); product != null; product = await cursor.next()) {
    batch.push(product);
    if (batch.length < BATCH_SIZE) continue;
    await Promise.all(batch.map(indexProduct));
    onBatch(batch.length);
    batch = [];
  }
  if (batch.length) {
    await Promise.all(batch.map(indexProduct));
    onBatch(batch.length);
  }
}

async function run() {
  await mongoose.connect(config.mongoUri);
  await ensureProductsCollection();
  const total = await countAllProducts();
  console.log(`Indexing ${total} products...`);

  let indexed = 0;
  await indexInBatches(streamAllProductsForIndexing(), (n) => {
    indexed += n;
    console.log(`  ${indexed} / ${total}`);
  });

  await mongoose.disconnect();
  console.log(`\nDone — indexed ${indexed} products.`);
}

run().catch((err) => {
  console.error("reindexProducts failed:", err);
  process.exit(1);
});
