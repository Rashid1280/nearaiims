const Property = require("../models/Property");

// escape regex characters so user text is matched literally
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function searchProperties({
  location,
  propertyType,
  minPrice,
  maxPrice,
}) {
  const filter = { isAvailable: true };

  if (location) {
    filter.location = { $regex: escapeRegex(String(location)), $options: "i" };
  }
  if (propertyType) {
    filter.propertyType = propertyType;
  }
  if (minPrice || maxPrice) {
    filter.pricePerNight = {};
    if (minPrice) filter.pricePerNight.$gte = Number(minPrice);
    if (maxPrice) filter.pricePerNight.$lte = Number(maxPrice);
  }

  return Property.find(filter).select("-ownerContactNumber");
}

module.exports = { searchProperties };
