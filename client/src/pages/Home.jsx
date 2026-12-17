import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import heroImage from "../assets/hero.webp";
import FilterBar from "../components/FilterBar.jsx";
import PropertyCard, {
  PropertyCardSkeleton,
} from "../components/PropertyCard.jsx";

const STEPS = [
  {
    title: "Search",
    body: "Filter by location, type and price, or describe what you need in one sentence.",
  },
  {
    title: "Pick dates and pay",
    body: "Choose your dates and pay online. Booking is instant, with no waiting for the owner to approve.",
  },
  {
    title: "Get the owner's number",
    body: "Once your payment is confirmed, the owner's phone number appears in your dashboard.",
  },
];

function Home() {
  const navigate = useNavigate();

  const [location, setLocation] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // newest three stays for the "Recently listed" row
  const [recent, setRecent] = useState([]);
  const [recentLoading, setRecentLoading] = useState(true);

  // builds a query string from whatever filters were filled in, then sends
  // the user to the results page with those filters attached to the URL
  function handleSearch(e) {
    e.preventDefault();

    const params = new URLSearchParams();
    if (location) params.set("location", location);
    if (propertyType) params.set("propertyType", propertyType);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);

    navigate(`/properties?${params.toString()}`);
  }

  useEffect(() => {
    async function fetchRecent() {
      try {
        const response = await api.get("/api/properties");
        const newestFirst = [...response.data].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );
        setRecent(newestFirst.slice(0, 3));
      } catch (error) {
        // not important enough to show an error: the row simply stays hidden
        console.error("Failed to load recent stays:", error);
      } finally {
        setRecentLoading(false);
      }
    }
    fetchRecent();
  }, []);

  return (
    <>
      {/* ================= hero ================= */}
      <section className="container-page pt-4 sm:pt-6">
        <div className="grid grid-cols-1 gap-8 rounded-[2rem] bg-mist px-6 pt-10 pb-6 sm:px-10 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-x-4 md:pt-14 md:pb-0 lg:px-14">
          <div className="order-1">
            <h1 className="animate-rise text-4xl leading-[1.04] tracking-[-0.03em] text-balance motion-reduce:animate-none sm:text-5xl lg:text-[3.5rem]">
              Find a stay near AIIMS Raipur
            </h1>
            <p className="mt-5 max-w-md animate-rise text-lg text-muted [animation-delay:90ms] motion-reduce:animate-none">
              Rooms and homes for patients and their families, close to the
              hospital. Book by the night and pay online.
            </p>
          </div>

          <img
            src={heroImage}
            alt=""
            className="order-3 mx-auto w-full max-w-md animate-rise [animation-delay:180ms] motion-reduce:animate-none md:order-2 md:max-w-none"
          />

          <FilterBar
            location={location}
            setLocation={setLocation}
            propertyType={propertyType}
            setPropertyType={setPropertyType}
            minPrice={minPrice}
            setMinPrice={setMinPrice}
            maxPrice={maxPrice}
            setMaxPrice={setMaxPrice}
            onSubmit={handleSearch}
            className="relative z-10 order-2 animate-rise [animation-delay:260ms] motion-reduce:animate-none md:order-3 md:col-span-2 md:-mb-11"
          />
        </div>
      </section>

      {/* ================= recently listed ================= */}
      {(recentLoading || recent.length > 0) && (
        <section className="container-page pt-24 md:pt-28">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl">Recently listed</h2>
              <p className="mt-2 text-muted">
                New places from owners near the hospital.
              </p>
            </div>
            <Link to="/properties" className="btn btn-outline btn-sm shrink-0">
              See all stays
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {recentLoading ? (
              <>
                <PropertyCardSkeleton />
                <PropertyCardSkeleton />
                <PropertyCardSkeleton />
              </>
            ) : (
              recent.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))
            )}
          </div>
        </section>
      )}

      {/* ================= how it works ================= */}
      <section className="container-page pt-24 md:pt-28">
        <h2 className="max-w-md text-3xl sm:text-4xl">
          Book a stay in three steps
        </h2>
        <ol className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
          {STEPS.map((step, index) => (
            <li key={step.title} className="md:px-8 md:first:pl-0 md:last:pr-0">
              <span
                className="font-display text-5xl font-semibold text-brand"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <h3 className="mt-4 text-xl">{step.title}</h3>
              <p className="mt-2 max-w-xs text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ================= for owners ================= */}
      <section className="container-page pt-24 md:pt-28">
        <div className="grid grid-cols-1 items-center gap-8 rounded-[2rem] bg-night px-8 py-12 md:grid-cols-[1fr_auto] md:px-14 md:py-14">
          <div>
            <h2 className="text-3xl text-white sm:text-4xl">
              Have a spare room or flat near AIIMS?
            </h2>
            <p className="mt-3 max-w-lg text-[#c9dce6]">
              List it for families who need somewhere to stay. You set the price
              and choose when it is available.
            </p>
          </div>
          <Link
            to="/add-property"
            className="btn min-h-12 bg-white px-7 text-brand hover:bg-mist"
          >
            List your place
          </Link>
        </div>
      </section>
    </>
  );
}

export default Home;
