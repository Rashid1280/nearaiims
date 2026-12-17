import { Search } from "lucide-react";
import { PROPERTY_TYPES } from "../constants";

function FilterBar({
  location,
  setLocation,
  propertyType,
  setPropertyType,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  onSubmit,
  flat = false, // true: hairline border instead of a floating shadow
  className = "",
}) {
  return (
    <form
      onSubmit={onSubmit}
      role="search"
      aria-label="Search stays"
      className={`rounded-3xl bg-white p-2.5 md:flex md:items-stretch ${
        flat ? "border border-field" : "shadow-float"
      } ${className}`}
    >
      <div className="grid flex-1 grid-cols-1 divide-y divide-line md:grid-cols-[1.5fr_1fr_0.75fr_0.75fr] md:divide-x md:divide-y-0">
        <label className="bar-cell">
          <span className="bar-label">Location</span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Tatibandh"
            className="bar-input"
          />
        </label>

        <label className="bar-cell">
          <span className="bar-label">Stay type</span>
          <select
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            className="bar-input"
          >
            <option value="">Any type</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <label className="bar-cell">
          <span className="bar-label">Min price (₹)</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="0"
            className="bar-input"
          />
        </label>

        <label className="bar-cell">
          <span className="bar-label">Max price (₹)</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Any"
            className="bar-input"
          />
        </label>
      </div>

      <button
        type="submit"
        className="btn btn-primary mt-2.5 min-h-14 w-full rounded-2xl px-8 text-base md:mt-0 md:ml-2.5 md:w-auto"
      >
        <Search size={18} aria-hidden="true" />
        Search
      </button>
    </form>
  );
}

export default FilterBar;
