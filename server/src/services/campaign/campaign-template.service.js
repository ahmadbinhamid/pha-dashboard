// services/campaign/campaign-template.service.js
// Saved email designs that new campaigns can start from.

const CampaignTemplate = require("../../models/CampaignTemplate");
const { httpError } = require("../../utils/http/httpError");
const { MAX_TEMPLATES, TEMPLATE_NAME_MAX } = require("../../constants/campaign.constants");

async function listTemplates(tenantId) {
  return CampaignTemplate.find({ tenant_id: tenantId }).sort({ updated_at: -1 }).limit(MAX_TEMPLATES).lean();
}

async function assertRoom(tenantId) {
  if ((await CampaignTemplate.countDocuments({ tenant_id: tenantId })) >= MAX_TEMPLATES) {
    throw httpError(`You can keep up to ${MAX_TEMPLATES} templates; delete one first`, 409);
  }
}

async function createTemplate(tenantId, { name, design }) {
  await assertRoom(tenantId);
  const created = await CampaignTemplate.create({ tenant_id: tenantId, name, design });
  return created.toObject();
}

async function updateTemplate(id, tenantId, patch) {
  const updated = await CampaignTemplate.findOneAndUpdate(
    { _id: id, tenant_id: tenantId },
    { $set: patch },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!updated) throw httpError("Template not found", 404);
  return updated;
}

/** A copy named "… (copy)", trimmed to the name limit. */
async function duplicateTemplate(id, tenantId) {
  const source = await CampaignTemplate.findOne({ _id: id, tenant_id: tenantId }).lean();
  if (!source) throw httpError("Template not found", 404);
  await assertRoom(tenantId);
  const name = `${source.name} (copy)`.slice(0, TEMPLATE_NAME_MAX);
  return (await CampaignTemplate.create({ tenant_id: tenantId, name, design: source.design })).toObject();
}

async function deleteTemplate(id, tenantId) {
  const { deletedCount } = await CampaignTemplate.deleteOne({ _id: id, tenant_id: tenantId });
  if (!deletedCount) throw httpError("Template not found", 404);
  return { _id: id };
}

module.exports = { listTemplates, createTemplate, updateTemplate, duplicateTemplate, deleteTemplate };
