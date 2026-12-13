// utils/mongoBatch.js
// Helpers for sweeps: chunk a cursor, insert without failing on repeats.

/** Yields arrays of up to `size` items from any (async) iterable. */
async function* inBatches(iterable, size) {
  let batch = [];
  for await (const item of iterable) {
    batch.push(item);
    if (batch.length >= size) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length) yield batch;
}

/** Inserts what's new; rows a unique index rejects are skipped, not thrown. */
async function insertNewDocs(Model, docs) {
  if (!docs.length) return [];
  try {
    return await Model.insertMany(docs, { ordered: false });
  } catch (err) {
    // A racing sweep inserted some first; return only what this one created.
    if (err.code !== 11000 && !err.writeErrors) throw err;
    return err.insertedDocs ?? [];
  }
}

module.exports = { inBatches, insertNewDocs };
