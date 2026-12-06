const { z } = require("zod");
const Property = require("../models/Property");

// read allowed types from the Mongoose schema: one source of truth
const PROPERTY_TYPES = Property.schema.path("propertyType").enumValues;

const locationSchema = z.string().trim().min(1).max(40);
const propertyTypeSchema = z.enum(PROPERTY_TYPES);
const priceSchema = z.number().min(0).max(1000000);

function readField(schema, value, label, notApplied) {
  if (value === null || value === undefined) return undefined;
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  notApplied.push(`${label}: ${String(value).slice(0, 40)}`);
  return undefined;
}

function validateFilters(raw) {
  const filters = {};
  const notApplied = [];
  const input = raw && typeof raw === "object" ? raw : {};

  const location = readField(
    locationSchema,
    input.location,
    "location",
    notApplied,
  );
  // "near AIIMS" is true of every listing, so never filter on it
  if (location && !/aiims/i.test(location)) filters.location = location;

  const propertyType = readField(
    propertyTypeSchema,
    input.propertyType,
    "property type",
    notApplied,
  );
  if (propertyType) filters.propertyType = propertyType;

  let minPrice = readField(
    priceSchema,
    input.minPrice,
    "min price",
    notApplied,
  );
  let maxPrice = readField(
    priceSchema,
    input.maxPrice,
    "max price",
    notApplied,
  );
  if (minPrice === 0) minPrice = undefined;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    notApplied.push(`price range: ${minPrice} to ${maxPrice}`);
    minPrice = undefined;
    maxPrice = undefined;
  }
  if (minPrice !== undefined) filters.minPrice = minPrice;
  if (maxPrice !== undefined) filters.maxPrice = maxPrice;

  // wishes the AI says we can't filter on go straight to notApplied
  const wishes = Array.isArray(input.unsupported) ? input.unsupported : [];
  for (const wish of wishes.slice(0, 5)) {
    if (typeof wish === "string" && wish.trim()) {
      notApplied.push(wish.trim().slice(0, 60));
    }
  }

  return { filters, notApplied };
}

module.exports = { validateFilters, PROPERTY_TYPES };
