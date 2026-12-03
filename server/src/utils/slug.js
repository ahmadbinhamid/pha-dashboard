// utils/slug.js

function generateSlug(title) {
  return title
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function ensureUniqueSlug(Model, baseSlug, excludeId = null, tenantId = null) {
  let slug = baseSlug;
  let counter = 2;

  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    if (tenantId) query.tenant_id = tenantId;

    // withDeleted: the unique index also covers soft-deleted docs.
    const exists = await Model.findOne(query).setOptions({ withDeleted: true });
    if (!exists) return slug;

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}

// Check-then-insert isn't atomic; retry so a racing loser converges.
async function createWithUniqueSlug(Model, baseSlug, buildDoc, { maxAttempts = 5, tenantId = null } = {}) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const slug = await ensureUniqueSlug(Model, baseSlug, null, tenantId);
    try {
      return await Model.create(buildDoc(slug));
    } catch (err) {
      const isSlugConflict = err.code === 11000 && err.keyPattern && "slug" in err.keyPattern;
      if (!isSlugConflict || attempt === maxAttempts - 1) throw err;
    }
  }
}

// Same check-then-save race as createWithUniqueSlug, for renames.
async function saveWithUniqueSlug(doc, Model, baseSlug, excludeId, { maxAttempts = 5, tenantId = null } = {}) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    doc.slug = await ensureUniqueSlug(Model, baseSlug, excludeId, tenantId);
    try {
      return await doc.save();
    } catch (err) {
      const isSlugConflict = err.code === 11000 && err.keyPattern && "slug" in err.keyPattern;
      if (!isSlugConflict || attempt === maxAttempts - 1) throw err;
    }
  }
}

module.exports = { generateSlug, ensureUniqueSlug, createWithUniqueSlug, saveWithUniqueSlug };
