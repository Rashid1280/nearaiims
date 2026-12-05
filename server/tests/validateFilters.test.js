const test = require("node:test");
const assert = require("node:assert");
const { validateFilters } = require("../services/validateFilters");

test("keeps valid fields and reports wishes", () => {
  const out = validateFilters({
    location: "Pandri",
    propertyType: "Room",
    minPrice: null,
    maxPrice: 1500,
    unsupported: ["quiet"],
  });
  assert.deepStrictEqual(out.filters, {
    location: "Pandri",
    propertyType: "Room",
    maxPrice: 1500,
  });
  assert.deepStrictEqual(out.notApplied, ["quiet"]);
});

test("drops an unknown property type and reports it", () => {
  const out = validateFilters({ propertyType: "Villa" });
  assert.deepStrictEqual(out.filters, {});
  assert.deepStrictEqual(out.notApplied, ["property type: Villa"]);
});

test("rejects a price sent as text", () => {
  const out = validateFilters({ maxPrice: "1500" });
  assert.deepStrictEqual(out.filters, {});
  assert.deepStrictEqual(out.notApplied, ["max price: 1500"]);
});

test("drops both prices when min is above max", () => {
  const out = validateFilters({ minPrice: 2000, maxPrice: 1000 });
  assert.deepStrictEqual(out.filters, {});
  assert.deepStrictEqual(out.notApplied, ["price range: 2000 to 1000"]);
});

test("never filters on AIIMS and does not warn", () => {
  const out = validateFilters({ location: "near AIIMS" });
  assert.deepStrictEqual(out.filters, {});
  assert.deepStrictEqual(out.notApplied, []);
});

test("rejects a Mongo operator object as location", () => {
  const out = validateFilters({ location: { $ne: "" } });
  assert.deepStrictEqual(out.filters, {});
  assert.deepStrictEqual(out.notApplied, ["location: [object Object]"]);
});

test("survives garbage input", () => {
  const empty = { filters: {}, notApplied: [] };
  assert.deepStrictEqual(validateFilters(null), empty);
  assert.deepStrictEqual(validateFilters("hello"), empty);
});
test("treats a minimum of 0 as no minimum", () => {
  const out = validateFilters({ minPrice: 0, maxPrice: 800 });
  assert.deepStrictEqual(out.filters, { maxPrice: 800 });
  assert.deepStrictEqual(out.notApplied, []);
});
