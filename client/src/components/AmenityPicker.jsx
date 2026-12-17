import { Check } from "lucide-react";
import { AMENITIES } from "../constants";

// Amenity tiles that behave like checkboxes.
function AmenityPicker({ selected, onToggle }) {
  return (
    <fieldset>
      <legend className="sr-only">Amenities</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.entries(AMENITIES).map(([value, { label, Icon }]) => (
          <label key={value} className="relative block cursor-pointer">
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={() => onToggle(value)}
              className="peer sr-only"
            />
            <span className="flex flex-col items-start gap-2.5 rounded-xl border border-line bg-white p-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/25 peer-checked:border-brand peer-checked:bg-mist peer-checked:text-brand peer-focus-visible:border-brand peer-focus-visible:ring-4 peer-focus-visible:ring-brand/30">
              <Icon size={20} />
              {label}
            </span>
            <Check
              size={16}
              className="pointer-events-none absolute top-3 right-3 hidden text-brand peer-checked:block"
              aria-hidden="true"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default AmenityPicker;
