import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { PROPERTY_TYPES } from "../constants";
import Field from "../components/Field";
import AmenityPicker from "../components/AmenityPicker";
import PhotoPicker from "../components/PhotoPicker";

const MAX_PHOTOS = 6;
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB; file.size is measured in bytes
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function photoError(files) {
  if (files.length > MAX_PHOTOS) return `Maximum ${MAX_PHOTOS} photos.`;
  if (files.some((f) => !ALLOWED_TYPES.includes(f.type)))
    return "Photos must be JPG, PNG or WEBP.";
  if (files.some((f) => f.size > MAX_BYTES))
    return "Each photo must be under 5 MB.";
  return "";
}

function AddProperty() {
  const navigate = useNavigate();

  const [propertyType, setPropertyType] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [address, setAddress] = useState("");
  const [distanceFromAiimsKm, setDistanceFromAiimsKm] = useState("");
  const [pricePerNight, setPricePerNight] = useState("");
  const [amenities, setAmenities] = useState([]);
  const [ownerContactNumber, setOwnerContactNumber] = useState("");
  const [images, setImages] = useState([]);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // adds or removes one amenity from the array, depending on whether it's already selected
  function toggleAmenity(amenity) {
    setAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity],
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (images.length === 0) {
      setError("Please select at least one image.");
      return;
    }

    const photoProblem = photoError(images);
    if (photoProblem) {
      setError(photoProblem);
      return;
    }

    // FormData, not a plain object - required whenever a request includes real files
    const formData = new FormData();
    formData.append("propertyType", propertyType);
    formData.append("description", description);
    formData.append("location", location);
    formData.append("address", address);
    if (distanceFromAiimsKm)
      formData.append("distanceFromAiimsKm", distanceFromAiimsKm);
    formData.append("pricePerNight", pricePerNight);
    formData.append("ownerContactNumber", ownerContactNumber);

    // each selected amenity appended under the same key - builds an array on the backend
    amenities.forEach((amenity) => formData.append("amenities", amenity));

    // each selected file appended under 'images' - matches upload.array('images', 6) on the backend
    images.forEach((file) => formData.append("images", file));

    setSubmitting(true);
    try {
      const response = await api.post("/api/properties", formData);
      navigate(`/properties/${response.data._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to create listing. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-page">
      <div className="mx-auto max-w-2xl py-10 md:py-14">
        <h1 className="text-4xl">List your place</h1>
        <p className="mt-3 text-muted">
          Clear photos and an honest description help families choose.
        </p>

        <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-10">
          <section className="flex flex-col gap-5">
            <h2 className="text-xl">About the place</h2>
            <Field label="Property type">
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                required
                className="field"
              >
                <option value="">Select type</option>
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows="4"
                className="field"
              />
            </Field>
          </section>

          <section className="flex flex-col gap-5 border-t border-line pt-10">
            <h2 className="text-xl">Where it is</h2>
            <Field label="Location">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                placeholder="e.g. Tatibandh, Raipur"
                className="field"
              />
            </Field>
            <Field label="Full address">
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="field"
              />
            </Field>
            <Field
              label="Distance from AIIMS (km)"
              hint="Optional, but it helps families compare stays."
            >
              <input
                type="number"
                inputMode="decimal"
                value={distanceFromAiimsKm}
                onChange={(e) => setDistanceFromAiimsKm(e.target.value)}
                step="0.1"
                min="0"
                className="field"
              />
            </Field>
          </section>

          <section className="flex flex-col gap-5 border-t border-line pt-10">
            <h2 className="text-xl">Price and contact</h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Price per night (₹)">
                <input
                  type="number"
                  inputMode="numeric"
                  value={pricePerNight}
                  onChange={(e) => setPricePerNight(e.target.value)}
                  required
                  min="0"
                  className="field"
                />
              </Field>
              <Field
                label="Owner contact number"
                hint="Guests see this only after they pay."
              >
                <input
                  type="tel"
                  inputMode="tel"
                  value={ownerContactNumber}
                  onChange={(e) => setOwnerContactNumber(e.target.value)}
                  required
                  className="field"
                />
              </Field>
            </div>
          </section>

          <section className="flex flex-col gap-5 border-t border-line pt-10">
            <h2 className="text-xl">What&apos;s included</h2>
            <AmenityPicker selected={amenities} onToggle={toggleAmenity} />
          </section>

          <section className="flex flex-col gap-5 border-t border-line pt-10">
            <h2 className="text-xl">Photos</h2>
            <PhotoPicker
              label="Up to 6 photos. The first one is the cover."
              hint="JPG, PNG or WEBP, up to 5 MB each"
              files={images}
              onChange={(e) => setImages(Array.from(e.target.files))}
              required
            />
          </section>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-danger-soft p-3 text-sm text-danger"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary min-h-12 w-full text-base"
          >
            {submitting ? "Creating listing..." : "Create listing"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AddProperty;
