// controllers/category-mapping.controller.js

const categoryMappingService = require("../services/category-mapping.service");
const { success, notFound, systemfailure } = require("../utils/http/response");

// Service 404s (unknown category/platform) pass through; the rest are 500s.
function handleError(res, err) {
  if (err.status === 404) return notFound(res, err.message);
  return systemfailure(res, err);
}

exports.getOverview = async (req, res) => {
  try {
    return success(res, await categoryMappingService.getMappingOverview(req.tenantId));
  } catch (err) {
    return handleError(res, err);
  }
};

exports.upsertMapping = async (req, res) => {
  try {
    const { categoryId, platform } = req.params;
    const mapping = await categoryMappingService.upsertMapping(req.tenantId, categoryId, platform, req.body);
    return success(res, mapping, "Category mapping saved");
  } catch (err) {
    return handleError(res, err);
  }
};

exports.saveMappings = async (req, res) => {
  try {
    const mappings = await categoryMappingService.saveMappings(req.tenantId, req.body.changes);
    return success(res, mappings, "Category mappings saved");
  } catch (err) {
    return handleError(res, err);
  }
};

exports.deleteMapping = async (req, res) => {
  try {
    const { categoryId, platform } = req.params;
    const deleted = await categoryMappingService.deleteMapping(req.tenantId, categoryId, platform);
    if (!deleted) return notFound(res, "Category mapping not found");
    return success(res, null, "Category mapping removed");
  } catch (err) {
    return handleError(res, err);
  }
};

exports.getForProduct = async (req, res) => {
  try {
    const mapped = await categoryMappingService.getMappedCategoriesForProduct(req.tenantId, req.params.productId);
    if (!mapped) return notFound(res, "Product not found");
    return success(res, mapped);
  } catch (err) {
    return handleError(res, err);
  }
};
