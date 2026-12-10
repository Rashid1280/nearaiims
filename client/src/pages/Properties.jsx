import { useState, useEffect } from "react";
import { Info, SearchX, Sparkles } from "lucide-react";
import api from "../api/axios";
import PropertyCard, {
  PropertyCardSkeleton,
} from "../components/PropertyCard.jsx";
import FilterBar from "../components/FilterBar.jsx";
import { useSearchParams } from "react-router-dom";

function Properties() {
  const [searchParams] = useSearchParams();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [propertyType, setPropertyType] = useState(
    searchParams.get("propertyType") || "",
  );
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");

  // AI search box
  const [aiSentence, setAiSentence] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [aiNotApplied, setAiNotApplied] = useState([]);

  // builds the filter object and asks the backend for matching properties
  async function fetchProperties() {
    setLoading(true);
    setError("");
    const params = {};
    if (location) params.location = location;
    if (propertyType) params.propertyType = propertyType;
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;

    try {
      const response = await api.get("/api/properties", { params });
      setProperties(response.data);
    } catch (error) {
      console.error("Failed to fetch properties:", error);
      setError("Could not load stays. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // runs once on page load only - no filter yet so all properties shows at once
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProperties();
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    setAiMessage("");
    setAiNotApplied([]);
    fetchProperties();
  }

  // sends the sentence to the AI route and fills the filter form with the answer
  async function handleAiSearch(e) {
    e.preventDefault();
    const sentence = aiSentence.trim();
    if (!sentence) return;

    setAiLoading(true);
    setAiMessage("");
    setAiNotApplied([]);

    try {
      const response = await api.post("/api/search/ai", { sentence });
      const { filtersApplied, notApplied, results, usedAI } = response.data;

      if (usedAI) {
        setLocation(filtersApplied.location || "");
        setPropertyType(filtersApplied.propertyType || "");
        setMinPrice(filtersApplied.minPrice ?? "");
        setMaxPrice(filtersApplied.maxPrice ?? "");
      } else {
        setAiMessage(
          "AI search is unavailable right now. Showing all stays. You can still use the filters below.",
        );
      }
      setProperties(results);
      setAiNotApplied(notApplied);
    } catch (err) {
      setAiMessage(
        err.response?.data?.message ||
          "AI search failed. Please use the filters.",
      );
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="text-4xl sm:text-5xl">Stays near AIIMS Raipur</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">
        Rooms, flats and homes for patients and their families.
      </p>

      {/* ---------- describe it in a sentence ---------- */}
      <form
        onSubmit={handleAiSearch}
        className="mt-8 flex items-center gap-2 rounded-2xl border border-field bg-white p-2 pl-3 transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15"
      >
        <span
          className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-mist text-brand sm:grid"
          aria-hidden="true"
        >
          <Sparkles size={18} />
        </span>
        <input
          value={aiSentence}
          onChange={(e) => setAiSentence(e.target.value)}
          placeholder="Describe your stay, e.g. 1 BHK in Tatibandh under 2000"
          aria-label="Describe your stay in a sentence"
          maxLength={300}
          className="min-w-0 flex-1 bg-transparent px-1 py-2 text-[0.9375rem] text-ink placeholder:text-placeholder focus:outline-hidden"
        />
        <button
          type="submit"
          disabled={aiLoading}
          className="btn btn-primary shrink-0"
        >
          <Sparkles size={16} className="sm:hidden" aria-hidden="true" />
          {aiLoading ? "Thinking..." : "Ask AI"}
        </button>
      </form>

      <div aria-live="polite">
        {aiMessage && (
          <p className="mt-3 flex items-start gap-2 text-sm text-muted">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {aiMessage}
          </p>
        )}
        {aiNotApplied.length > 0 && (
          <p className="mt-3 flex items-start gap-2 text-sm text-muted">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            Could not apply: {aiNotApplied.join(", ")}
          </p>
        )}
      </div>

      {/* ---------- filters ---------- */}
      <FilterBar
        flat
        location={location}
        setLocation={setLocation}
        propertyType={propertyType}
        setPropertyType={setPropertyType}
        minPrice={minPrice}
        setMinPrice={setMinPrice}
        maxPrice={maxPrice}
        setMaxPrice={setMaxPrice}
        onSubmit={handleSearch}
        className="mt-4"
      />

      {/* ---------- results ---------- */}
      {loading ? (
        <div role="status" className="mt-10">
          <span className="sr-only">Loading stays...</span>
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <PropertyCardSkeleton key={n} />
            ))}
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-10 rounded-2xl bg-danger-soft px-6 py-10 text-center"
        >
          <p className="font-medium text-danger">{error}</p>
          <button
            onClick={fetchProperties}
            className="btn btn-outline btn-sm mt-4"
          >
            Try again
          </button>
        </div>
      ) : properties.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-3xl bg-surface px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-brand">
            <SearchX size={26} aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-2xl">No stays found</h2>
          <p className="mt-2 max-w-sm text-muted">
            Try changing or removing a filter, then search again.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-10 text-sm text-muted" aria-live="polite">
            {properties.length} {properties.length === 1 ? "stay" : "stays"}{" "}
            available
          </p>
          <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => (
              <PropertyCard key={property._id} property={property} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default Properties;
