import { Link } from "react-router-dom";
import { BedDouble, Hospital } from "lucide-react";
import { AMENITIES } from "../constants";
import { formatINR, formatKm } from "../utils/format";

function PropertyCard({ property }) {
  if (!property) return null;
  const {
    _id,
    propertyType,
    location,
    address,
    pricePerNight,
    distanceFromAiimsKm,
    images,
    amenities,
  } = property;

  const hasDistance =
    distanceFromAiimsKm !== undefined && distanceFromAiimsKm !== null;

  return (
    <Link
      to={`/properties/${_id}`}
      className="group block rounded-2xl focus-visible:outline-offset-4"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
        {images && images.length > 0 ? (
          <img
            src={images[0]}
            alt={`${propertyType} in ${location}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
            <BedDouble size={30} aria-hidden="true" />
            <span className="text-sm">No photos yet</span>
          </div>
        )}
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-lg leading-snug">
            {propertyType} in {location}
          </h3>
          <p className="mt-0.5 truncate text-sm text-muted">{address}</p>
        </div>
        <p className="shrink-0 text-right font-display text-lg leading-snug font-semibold tabular-nums">
          {formatINR(pricePerNight)}
          <span className="block font-sans text-xs font-normal text-muted">
            per night
          </span>
        </p>
      </div>

      {hasDistance && (
        <p className="mt-3">
          <span className="chip bg-sun-soft text-sun-ink">
            <Hospital size={14} aria-hidden="true" />
            {formatKm(distanceFromAiimsKm)} km from AIIMS
          </span>
        </p>
      )}

      {amenities && amenities.length > 0 && (
        <ul
          className={`flex flex-wrap gap-x-4 gap-y-1.5 ${hasDistance ? "mt-2.5" : "mt-3"}`}
        >
          {amenities.map((amenity) => {
            const Icon = AMENITIES[amenity]?.Icon;
            return (
              <li
                key={amenity}
                className="inline-flex items-center gap-1.5 text-[0.8125rem] text-muted"
              >
                {Icon && <Icon size={15} aria-hidden="true" />}
                {AMENITIES[amenity]?.label || amenity}
              </li>
            );
          })}
        </ul>
      )}
    </Link>
  );
}

export function PropertyCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skeleton aspect-[4/3] rounded-2xl" />
      <div className="skeleton mt-4 h-5 w-3/4" />
      <div className="skeleton mt-2 h-4 w-1/2" />
    </div>
  );
}

export default PropertyCard;
