// controllers/product.controller.js

const {
  generateNextSku,
  generateVariantsForProduct,
  ensureInventoryForProduct,
  getProducts,
  getProductStats,
  getProductsByIds,
  getProductSuggestions,
  findProductById,
  addProductNote,
  updateProductNote,
  deleteProductNote,
  sendProductInfoEmail,
  getProductBySlugOrId,
  getPopulatedProduct,
  createProductRecordWithSlug,
  getVariantsByProduct,
  listVariantIdsForProduct,
  findVariant,
  getPopulatedVariant,
  hasMarketplaceListings,
  saveProduct,
  saveProductWithUniqueSlug,
  softDeleteProduct,
  saveVariant,
  applyStockEntries,
  toPublicProduct,
} = require("../services/product.service");
const { requestPermissions } = require("../services/membership.service");
const { ownedRefs } = require("../services/tenant-refs.service");
const searchService = require("../services/search/product.search.service");
const vehicleModelService = require("../services/vehicle-model.service");
const tagService = require("../services/tag.service");
const redirectService = require("../services/seo/redirect.service");
const { canonicalTwinSlug } = require("../services/seo/product-twin.service");
const { fanOutMarketplaceInventory } = require("../services/inventory.service");
const { enqueueSearchJob } = require("../queues/search.queue");
const { logger } = require("../loaders/logging");
const { generateSlug } = require("../utils/slug");
const { toPackage } = require("../utils/packageDimensions");
const { SHIPPING_METHOD } = require("../constants/shipping.constants");
const { STOREFRONT_PATH } = require("../constants/seo.constants");
const { duplicateKeyMessage } = require("../utils/duplicateKey");
const { buildProductFilter, buildFitmentFilter } = require("../utils/productFilter");
const { namedFitmentRows, toFitmentRow } = require("../services/marketplace/productFallbacks");
const {
  parseField,
  parseFormDataArrays,
  toBool,
} = require("../utils/formData");
const {
  PRODUCT_TYPE,
  PRODUCT_STATUS,
  PRODUCT_CONDITION,
  PRODUCT_SORT_OPTIONS,
  PRODUCT_STAFF_PERMISSIONS,
} = require("../constants/product.constants");
const {
  success,
  created,
  notFound,
  badRequest,
  requestConflict,
  systemfailure,
} = require("../utils/http/response");

// Best-effort: adds each vehicle combo to tenant catalog; never blocks saves.
async function syncVehicleModelCatalog(vehicles, tenantId) {
  const rows = vehicles.filter(Boolean);
  if (!rows.length) return;
  try {
    await vehicleModelService.upsertVehicleModelsFromRows(rows, tenantId);
  } catch (err) {
    logger.warn(`[product.controller] failed to sync vehicle model catalog: ${err.message}`);
  }
}

// Fire-and-forget; the worker re-fetches the product, so only the id is sent.
async function syncSearchIndex(productId) {
  try {
    await enqueueSearchJob("index_product", { productId: productId.toString() });
  } catch (err) {
    logger.warn(`[product.controller] failed to enqueue search index job: ${err.message}`);
  }
}

async function removeFromSearchIndex(productId) {
  try {
    await enqueueSearchJob("delete_product", { productId: productId.toString() });
  } catch (err) {
    logger.warn(`[product.controller] failed to enqueue search delete job: ${err.message}`);
  }
}

// Channel-read fields, each normalised so subdocs/id lists compare by value.
const scalar = (v) => (v === undefined || v === "" ? null : v);
const idList = (list) => (list || []).map((a) => String(a?._id ?? a));
const vehicleValue = (v) => ({
  make: scalar(v?.make),
  model: scalar(v?.model),
  model_code: scalar(v?.model_code),
  year_from: scalar(v?.year_from),
  year_to: scalar(v?.year_to),
});

const packageValue = (v) => toPackage(v);

// Multipart JSON list of fitments; rows naming no make or model are dropped.
const parseFitments = (raw) => namedFitmentRows(parseField(raw, [])).map(toFitmentRow);

// NOTE: no sku (channel identity) or tailgate flags (Transdirect only).
const MARKETPLACE_RELEVANT_PRODUCT_FIELDS = Object.freeze({
  title: scalar,
  description: scalar,
  price: scalar,
  brand: scalar,
  mpn: scalar,
  condition: scalar,
  authenticity: scalar,
  vehicle: vehicleValue,
  additional_fitments: (list) => (list || []).map(vehicleValue),
  // Google's product link is built from the slug.
  slug: scalar,
  // Untracked stock sends no eBay quantity and drops the item from Google.
  stock_control: scalar,
  shipping_cost: scalar,
  package: packageValue,
  attachments: idList,
  // Categories pick the mapped eBay/Google category; order decides which wins.
  categories: idList,
});

// Variant listings take title/description/brand/mpn/condition from the parent.
const MARKETPLACE_RELEVANT_VARIANT_FIELDS = Object.freeze({ price: scalar, sku: scalar, attachments: idList });

function snapshotFields(doc, fields) {
  return Object.fromEntries(Object.entries(fields).map(([field, normalise]) => [field, JSON.stringify(normalise(doc[field]))]));
}

function fieldsChanged(before, after) {
  return Object.keys(before).some((field) => before[field] !== after[field]);
}

const snapshotMarketplaceProductFields = (product) => snapshotFields(product, MARKETPLACE_RELEVANT_PRODUCT_FIELDS);
const snapshotMarketplaceVariantFields = (variant) => snapshotFields(variant, MARKETPLACE_RELEVANT_VARIANT_FIELDS);
const marketplaceProductFieldsChanged = fieldsChanged;
const marketplaceVariantFieldsChanged = fieldsChanged;

// Best-effort fan-out; a queue/DB hiccup never fails the update response.
async function bestEffortFanOut(productId, variantId, tenantId) {
  try {
    await fanOutMarketplaceInventory(productId, variantId, tenantId);
  } catch (err) {
    logger.warn(
      `[product.controller] failed to fan out marketplace sync for product ${productId}` +
        `${variantId ? ` variant ${variantId}` : ""}: ${err.message}`,
    );
  }
}

// Product changes can affect variant listings; fan out to base + variants.
async function fanOutProductChangeToListings(productId, tenantId) {
  await bestEffortFanOut(productId, null, tenantId);
  try {
    const variantIds = await listVariantIdsForProduct(productId, tenantId);
    for (const variantId of variantIds) {
      await bestEffortFanOut(productId, variantId, tenantId);
    }
  } catch (err) {
    logger.warn(`[product.controller] failed to enumerate variants for marketplace fan-out on product ${productId}: ${err.message}`);
  }
}

// Mongo-style sort for hydrated hits; Typesense only ranks by relevance.
function sortByFields(items, sortSpec) {
  const entries = Object.entries(sortSpec);
  return [...items].sort((a, b) => {
    for (const [field, dir] of entries) {
      if (a[field] < b[field]) return -1 * dir;
      if (a[field] > b[field]) return 1 * dir;
    }
    return 0;
  });
}

// Caps Typesense hits hydrated/stock-filtered in JS per page; raise if needed.
const SEARCH_CANDIDATE_LIMIT = 250;

// Mobile create's "Add to Tag Queue"; a queue hiccup never fails the create.
async function queueNewProductTags(productId, req) {
  try {
    await tagService.addToQueue(req.tenantId, req.user?._id, { product_id: productId });
  } catch (err) {
    logger.warn(`[product.controller] failed to queue tags for new product ${productId}: ${err.message}`);
  }
}

// Signed-in staff without catalogue access get the same view as a shopper.
function isCatalogueStaff(req) {
  if (!req.user) return false;
  const held = requestPermissions(req);
  return PRODUCT_STAFF_PERMISSIONS.some((p) => held.includes(p));
}

// Typesense-ranked page for a search query (throws if Typesense is down).
async function typesenseProductPage(req, { page, limit, skip, stockFilter, channelFilter }) {
  const categories = req.query.categories
    ? (Array.isArray(req.query.categories) ? req.query.categories : req.query.categories.split(","))
        .map((c) => c.trim())
        .filter(Boolean)
    : [];

  const { ids } = await searchService.searchProducts({
    q: req.query.search,
    tenantId: req.tenantId,
    publishedOnly: !isCatalogueStaff(req),
    categories,
    condition: req.query.condition || undefined,
    authenticity: req.query.authenticity || undefined,
    priceMin: req.query.price_min,
    priceMax: req.query.price_max,
    page: 1,
    perPage: SEARCH_CANDIDATE_LIMIT,
  });

  // NOTE: the index can be stale and holds one vehicle, so Mongo re-checks.
  const visibility = buildProductFilter({}, { authenticated: isCatalogueStaff(req), tenantId: req.tenantId });
  const match = { ...visibility, ...buildFitmentFilter(req.query) };
  const { items } = await getProductsByIds(ids, { stockFilter, channelFilter, match });
  // Only override Typesense's relevance order if the caller asked for a sort.
  const sortSpec = req.query.sort ? PRODUCT_SORT_OPTIONS[req.query.sort] : null;
  const ordered = sortSpec ? sortByFields(items, sortSpec) : items;
  const total = ordered.length;
  return { items: ordered.slice(skip, skip + limit), total, page, pageSize: limit, totalPages: Math.ceil(total / limit) };
}

/** Linked files, categories and products, minus any from another tenant. */
async function productRefs(body, tenantId) {
  const { attachments, categories, related_products } = parseFormDataArrays(body);
  const [files, cats, related, digital] = await Promise.all([
    ownedRefs("Attachment", attachments, tenantId),
    ownedRefs("Category", categories, tenantId),
    ownedRefs("Product", related_products, tenantId),
    ownedRefs("Attachment", [body.digital_file], tenantId),
  ]);
  return { attachments: files, categories: cats, related_products: related, digital_file: digital[0] ?? null };
}

exports.getProducts = async (req, res) => {
  try {
    const staff = isCatalogueStaff(req);
    const { page, limit, skip } = req.pagination;
    const stockFilter = req.query.stock || undefined;
    const channelFilter = req.query.channel || undefined;

    if (req.query.search) {
      // NOTE: Typesense down degrades to the Mongo regex search, never a 500.
      const result = await typesenseProductPage(req, { page, limit, skip, stockFilter, channelFilter }).catch((err) => {
        logger.warn(`[product.controller] Typesense search failed, using Mongo fallback: ${err.message}`);
        return null;
      });
      if (result) return success(res, staff ? result : { ...result, items: result.items.map(toPublicProduct) });
    }

    const filter = buildProductFilter(req.query, { authenticated: staff, tenantId: req.tenantId });
    const sort = PRODUCT_SORT_OPTIONS[req.query.sort] || PRODUCT_SORT_OPTIONS.newest;

    const { items, total } = await getProducts(filter, { skip, limit, sort, stockFilter, channelFilter });

    return success(res, {
      items: staff ? items : items.map(toPublicProduct),
      total,
      page,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getProductStats = async (req, res) => {
  try {
    const stats = await getProductStats(req.tenantId);
    return success(res, stats);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.suggestProducts = async (req, res) => {
  try {
    const { ids, total } = await searchService.suggestProducts({
      tenantId: req.tenantId,
      q: req.query.q,
      limit: req.query.limit,
    });
    const items = await getProductSuggestions(ids, req.tenantId);
    return success(res, { items, total });
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getProduct = async (req, res) => {
  try {
    const staff = isCatalogueStaff(req);
    const product = await getProductBySlugOrId(req.params.slug, req.tenantId, { publicOnly: !staff });
    if (!product) return notFound(res, "Product not found");
    // Unauthenticated callers can't see unpublished/draft products by slug either
    if (
      !staff &&
      (!product.is_published_online || product.status !== PRODUCT_STATUS.ACTIVE)
    ) {
      return notFound(res, "Product not found");
    }
    if (staff) return success(res, product);
    const canonicalSlug = await canonicalTwinSlug(req.tenantId, product);
    return success(res, { ...toPublicProduct(product), canonical_slug: canonicalSlug });
  } catch (err) {
    return systemfailure(res, err);
  }
};

// create/duplicate skip fan-out: a new product has no listings yet.
exports.createProduct = async (req, res) => {
  try {
    const body = req.body || {};
    const {
      title,
      description,
      type,
      status,
      is_published_online,
      price,
      compare_price,
      cost_price,
      is_taxable,
      sku,
      barcode,
      stock_control,
      has_variants,
      brand,
      mpn,
      condition,
      authenticity,
      stock_entries,
      vehicle,
      additional_fitments,
      shipping_cost,
      package: pkg,
      bay,
      shipping_method,
      tailgate_pickup,
      tailgate_delivery,
    } = body;

    if (!title) return badRequest(res, "Title is required");

    const { tags, choices } = parseFormDataArrays(body);
    const refs = await productRefs(body, req.tenantId);
    const parsedVehicle = parseField(vehicle, null);
    const parsedFitments = parseFitments(additional_fitments);

    const autoSku = await generateNextSku(req.tenant);

    const product = await createProductRecordWithSlug({
      title,
      description: description || "",
      type: type !== undefined ? type : PRODUCT_TYPE.PHYSICAL,
      status: status !== undefined ? status : PRODUCT_STATUS.DRAFT,
      is_published_online: toBool(is_published_online),
      price: price !== undefined ? Number(price) : 0,
      compare_price: compare_price ? Number(compare_price) : null,
      cost_price: cost_price ? Number(cost_price) : null,
      shipping_cost: shipping_cost ? Number(shipping_cost) : null,
      package: toPackage(pkg),
      bay: bay || null,
      shipping_method: shipping_method || SHIPPING_METHOD.STANDARD,
      tailgate_pickup: toBool(tailgate_pickup),
      tailgate_delivery: toBool(tailgate_delivery),
      is_taxable: toBool(is_taxable),
      sku: autoSku,
      barcode: barcode || null,
      stock_control: toBool(stock_control),
      has_variants: toBool(has_variants),
      brand: brand || null,
      mpn: mpn || null,
      condition: condition || PRODUCT_CONDITION.NEW,
      authenticity: authenticity || null,
      vehicle: parsedVehicle,
      additional_fitments: parsedFitments,
      attachments: refs.attachments,
      categories: refs.categories,
      tags,
      related_products: refs.related_products,
      choices,
      digital_file: refs.digital_file,
    }, generateSlug(title), req.tenantId);

    await syncVehicleModelCatalog([parsedVehicle, ...parsedFitments], req.tenantId);
    await syncSearchIndex(product._id);

    const parsedStockEntries = stock_entries
      ? JSON.parse(stock_entries)
      : [];

    if (product.has_variants && product.choices.length > 0) {
      const variants = await generateVariantsForProduct(product);
      if (product.stock_control) {
        for (const v of variants)
          await ensureInventoryForProduct(product._id, v._id, req.tenantId);
      }
    } else if (product.stock_control) {
      await ensureInventoryForProduct(product._id, null, req.tenantId);
      if (parsedStockEntries.length > 0) {
        await applyStockEntries(product._id, parsedStockEntries, {
          tenantId: req.tenantId,
          userId: req.user?._id,
        });
      }
    }

    if (toBool(body.add_to_tag_queue)) await queueNewProductTags(product._id, req);

    return created(res, await getPopulatedProduct(product._id, req.tenantId), "Product created");
  } catch (err) {
    // Name the index that rejected the write; slug and sku are both unique.
    const conflict = duplicateKeyMessage(err, "Product", { slug: "slug", sku: "SKU" });
    if (conflict) return requestConflict(res, conflict);
    return systemfailure(res, err);
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await findProductById(req.params.id, req.tenantId);
    if (!product) return notFound(res, "Product not found");

    // Snapshot pre-mutation; compared post-save to decide the channel fan-out.
    const beforeMarketplaceFields = snapshotMarketplaceProductFields(product);

    const body = req.body || {};
    const {
      title,
      description,
      type,
      status,
      is_published_online,
      price,
      compare_price,
      cost_price,
      is_taxable,
      sku,
      barcode,
      stock_control,
      has_variants,
      brand,
      mpn,
      condition,
      authenticity,
      digital_file,
      vehicle,
      additional_fitments,
      shipping_cost,
      package: pkg,
      bay,
      shipping_method,
      tailgate_pickup,
      tailgate_delivery,
    } = body;

    let pendingSlugBase = null;
    if (title !== undefined && title !== product.title) {
      if (!product.slug_locked) pendingSlugBase = generateSlug(title);
      product.title = title;
    }

    if (description !== undefined) product.description = description;
    if (type !== undefined) product.type = type;
    if (status !== undefined) product.status = status;
    if (is_published_online !== undefined)
      product.is_published_online = toBool(is_published_online);
    if (price !== undefined) product.price = Number(price);
    if (compare_price !== undefined)
      product.compare_price =
        compare_price === "" || compare_price === null
          ? null
          : Number(compare_price);
    if (cost_price !== undefined)
      product.cost_price =
        cost_price === "" || cost_price === null ? null : Number(cost_price);
    if (shipping_cost !== undefined)
      product.shipping_cost =
        shipping_cost === "" || shipping_cost === null ? null : Number(shipping_cost);
    if (is_taxable !== undefined) product.is_taxable = toBool(is_taxable);
    if (sku !== undefined) product.sku = sku || null;
    if (barcode !== undefined) product.barcode = barcode || null;
    if (stock_control !== undefined)
      product.stock_control = toBool(stock_control);
    if (has_variants !== undefined) product.has_variants = toBool(has_variants);
    if (brand !== undefined) product.brand = brand || null;
    if (mpn !== undefined) product.mpn = mpn || null;
    if (condition !== undefined) product.condition = condition || PRODUCT_CONDITION.NEW;
    if (authenticity !== undefined) product.authenticity = authenticity || null;
    const refs = await productRefs(body, req.tenantId);
    if (digital_file !== undefined) product.digital_file = refs.digital_file;
    if (vehicle !== undefined) product.vehicle = parseField(vehicle, null);
    if (additional_fitments !== undefined) product.additional_fitments = parseFitments(additional_fitments);
    if (pkg !== undefined) product.package = toPackage(pkg);
    if (bay !== undefined) product.bay = bay || null;
    if (shipping_method) product.shipping_method = shipping_method;
    if (tailgate_pickup !== undefined) product.tailgate_pickup = toBool(tailgate_pickup);
    if (tailgate_delivery !== undefined) product.tailgate_delivery = toBool(tailgate_delivery);

    const { tags, choices } = parseFormDataArrays(body);

    const bodyKeys = Object.keys(body);
    if (bodyKeys.includes("attachments")) product.attachments = refs.attachments;
    if (bodyKeys.includes("categories")) product.categories = refs.categories;
    if (bodyKeys.includes("tags")) product.tags = tags;
    if (bodyKeys.includes("related_products")) product.related_products = refs.related_products;

    const choicesChanged =
      bodyKeys.includes("choices") &&
      JSON.stringify(choices) !==
        JSON.stringify(product.choices.map((c) => c.toObject()));

    if (bodyKeys.includes("choices")) product.choices = choices;

    if (pendingSlugBase) {
      const oldSlug = product.slug;
      await saveProductWithUniqueSlug(product, pendingSlugBase);
      await redirectService.recordSlugChange(req.tenantId, STOREFRONT_PATH.PRODUCT, oldSlug, product.slug);
    } else {
      await saveProduct(product);
    }

    if (vehicle !== undefined || additional_fitments !== undefined) {
      await syncVehicleModelCatalog([product.vehicle, ...product.additional_fitments], req.tenantId);
    }
    await syncSearchIndex(product._id);

    // Fan out only when a field a channel payload reads changed (not notes/tags).
    if (marketplaceProductFieldsChanged(beforeMarketplaceFields, snapshotMarketplaceProductFields(product))) {
      await fanOutProductChangeToListings(product._id, req.tenantId);
    }

    if (choicesChanged && product.has_variants && product.choices.length > 0) {
      const newVariants = await generateVariantsForProduct(product);
      if (product.stock_control) {
        for (const v of newVariants)
          await ensureInventoryForProduct(product._id, v._id, req.tenantId);
      }
    }

    if (product.stock_control && !product.has_variants) {
      await ensureInventoryForProduct(product._id, null, req.tenantId);
    }

    return success(res, await getPopulatedProduct(product._id, req.tenantId), "Product updated");
  } catch (err) {
    const conflict = duplicateKeyMessage(err, "Product", { slug: "slug", sku: "SKU" });
    if (conflict) return requestConflict(res, conflict);
    return systemfailure(res, err);
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await findProductById(req.params.id, req.tenantId);
    if (!product) return notFound(res, "Product not found");

    const hasListing = await hasMarketplaceListings(product._id);
    if (hasListing) {
      return requestConflict(res, "Cannot delete a product that has a marketplace listing. Remove the listing first.");
    }

    await softDeleteProduct(product);
    await removeFromSearchIndex(product._id);
    return success(res, null, "Product deleted");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.duplicateProduct = async (req, res) => {
  try {
    const original = await findProductById(req.params.id, req.tenantId);
    if (!original) return notFound(res, "Product not found");

    const clone = await createProductRecordWithSlug({
      title: `${original.title} (Copy)`,
      description: original.description,
      type: original.type,
      status: PRODUCT_STATUS.DRAFT,
      is_published_online: false,
      price: original.price,
      compare_price: original.compare_price,
      cost_price: original.cost_price,
      shipping_cost: original.shipping_cost,
      is_taxable: original.is_taxable,
      sku: null,
      barcode: null,
      stock_control: original.stock_control,
      has_variants: original.has_variants,
      brand: original.brand,
      mpn: original.mpn,
      condition: original.condition,
      authenticity: original.authenticity,
      vehicle: original.vehicle,
      additional_fitments: original.additional_fitments,
      attachments: original.attachments,
      categories: original.categories,
      tags: original.tags,
      choices: original.choices,
      digital_file: original.digital_file,
    }, generateSlug(`${original.title} copy`), req.tenantId);

    if (clone.has_variants && clone.choices.length > 0) {
      await generateVariantsForProduct(clone);
    }

    await syncSearchIndex(clone._id);

    return created(res, await getPopulatedProduct(clone._id, req.tenantId), "Product duplicated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getVariants = async (req, res) => {
  try {
    const product = await findProductById(req.params.id, req.tenantId);
    if (!product) return notFound(res, "Product not found");

    const variants = await getVariantsByProduct(product._id, req.tenantId);
    return success(res, variants);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateVariant = async (req, res) => {
  try {
    const variant = await findVariant(req.params.variantId, req.params.id, req.tenantId);
    if (!variant) return notFound(res, "Variant not found");

    // Same snapshot as updateProduct, scoped to this variant's override fields.
    const beforeMarketplaceFields = snapshotMarketplaceVariantFields(variant);

    const body = req.body || {};
    const {
      price,
      compare_price,
      cost_price,
      sku,
      barcode,
      is_active,
      digital_file,
    } = body;

    if (price !== undefined) variant.price = Number(price);
    if (compare_price !== undefined)
      variant.compare_price =
        compare_price === "" || compare_price === null
          ? null
          : Number(compare_price);
    if (cost_price !== undefined)
      variant.cost_price =
        cost_price === "" || cost_price === null ? null : Number(cost_price);
    if (sku !== undefined) variant.sku = sku || null;
    if (barcode !== undefined) variant.barcode = barcode || null;
    if (is_active !== undefined) variant.is_active = toBool(is_active);
    const refs = await productRefs(body, req.tenantId);
    if (digital_file !== undefined) variant.digital_file = refs.digital_file;
    if (body.attachments !== undefined) variant.attachments = refs.attachments;

    await saveVariant(variant);

    // Fan out to this variant's listings only; siblings are never affected.
    if (marketplaceVariantFieldsChanged(beforeMarketplaceFields, snapshotMarketplaceVariantFields(variant))) {
      await bestEffortFanOut(variant.product, variant._id, req.tenantId);
    }

    return success(res, await getPopulatedVariant(variant._id, req.tenantId), "Variant updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.addProductNote = async (req, res) => {
  try {
    const product = await addProductNote(
      req.params.id,
      { text: req.body.text, userId: req.user?._id },
      req.tenantId,
    );
    if (!product) return notFound(res, "Product not found");
    return created(res, product, "Note added");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateProductNote = async (req, res) => {
  try {
    const { id, noteId } = req.params;
    const product = await updateProductNote(id, noteId, { text: req.body.text }, req.tenantId);
    if (!product) return notFound(res, "Note not found");
    return success(res, product, "Note updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.deleteProductNote = async (req, res) => {
  try {
    const product = await deleteProductNote(req.params.id, req.params.noteId, req.tenantId);
    if (!product) return notFound(res, "Note not found");
    return success(res, product, "Note deleted");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.sendProductEmail = async (req, res) => {
  try {
    const product = await sendProductInfoEmail(
      req.params.id,
      { name: req.body.name, email: req.body.email },
      req.tenantId,
    );
    if (!product) return notFound(res, "Product not found");
    return success(res, product, "Email sent");
  } catch (err) {
    return systemfailure(res, err);
  }
};
