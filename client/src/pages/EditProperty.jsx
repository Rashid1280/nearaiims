import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext.jsx";
import { PROPERTY_TYPES } from "../constants";
import Field from "../components/Field";
import AmenityPicker from "../components/AmenityPicker";
import PhotoPicker from "../components/PhotoPicker";

function EditProperty() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [propertyType, setPropertyType] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [address, setAddress] = useState("");
  const [distanceFromAiimsKm, setDistanceFromAiimsKm] = useState("");
  const [pricePerNight, setPricePerNight] = useState("");
  const [amenities, setAmenities] = useState([]);
  const [ownerContactNumber, setOwnerContactNumber] = useState("");
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [ownerId, setOwnerId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // loads the existing listing once, and fills every field with its current values
  useEffect(() => {
    async function fetchProperty() {
      try {
        const response = await api.get(`/api/properties/${id}`);
        const property = response.data;

        setPropertyType(property.propertyType);
        setDescription(property.description);
        setLocation(property.location);
        setAddress(property.address);
        setDistanceFromAiimsKm(property.distanceFromAiimsKm ?? "");
        setPricePerNight(property.pricePerNight);
        setAmenities(property.amenities || []);
        setOwnerContactNumber(property.ownerContactNumber || "");
        setExistingImages(property.images || []);
        setOwnerId(property.owner?._id || property.owner);
      } catch {
        setLoadError("Could not load this listing.");
      } finally {
        setLoading(false);
      }
    }

    fetchProperty();
  }, [id]);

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

    const formData = new FormData();
    formData.append("propertyType", propertyType);
    formData.append("description", description);
    formData.append("location", location);
    formData.append("address", address);
    if (distanceFromAiimsKm)
      formData.append("distanceFromAiimsKm", distanceFromAiimsKm);
    formData.append("pricePerNight", pricePerNight);
    formData.append("ownerContactNumber", ownerContactNumber);

    amenities.forEach((amenity) => formData.append("amenities", amenity));

    // only attach new photos if the owner actually picked replacements -
    // the backend leaves the existing images untouched when none are sent
    images.forEach((file) => formData.append("images", file));

    setSubmitting(true);
    try {
      await api.put(`/api/properties/${id}`, formData);
      navigate(`/properties/${id}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update listing. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p className="py-24 text-center text-muted" role="status">
        Loading listing...
      </p>
    );
  }

  if (loadError) {
    return (
      <div className="container-page py-24 text-center">
        <p className="font-medium text-danger">{loadError}</p>
        <Link to="/dashboard" className="btn btn-outline mt-6">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (user && ownerId && user.id !== ownerId) {
    return (
      <div className="container-page py-24 text-center">
        <p className="font-medium text-danger">
          You don&apos;t have permission to edit this listing.
        </p>
        <Link to="/dashboard" className="btn btn-outline mt-6">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page">
      <div className="mx-auto max-w-2xl py-10 md:py-14">
        <h1 className="text-4xl">Edit your place</h1>
        <p className="mt-3 text-muted">
          Changes show up on your listing as soon as you save.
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

            {existingImages.length > 0 && (
              <div>
                <span className="label">Current photos</span>
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {existingImages.map((path) => (
                    <li key={path}>
                      <img
                        src={path}
                        alt=""
                        className="aspect-[4/3] w-full rounded-xl object-cover"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <PhotoPicker
              label="Replace photos (optional)"
              hint="Leave this empty to keep the current photos"
              files={images}
              onChange={(e) => setImages(Array.from(e.target.files))}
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
            {submitting ? "Saving changes..." : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default EditProperty;
