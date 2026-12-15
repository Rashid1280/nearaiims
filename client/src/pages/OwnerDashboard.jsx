import { useState, useEffect } from "react";
import api from "../api/axios";
import { Link, useSearchParams } from "react-router-dom";
import {
  BedDouble,
  CalendarX,
  CheckCircle2,
  Inbox,
  ImageOff,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../utils/format";

const STATUS_LABELS = {
  payment_pending: "Payment pending",
  payment_failed: "Payment failed",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const TABS = [
  { id: "listings", label: "My listings" },
  { id: "received", label: "Bookings received" },
  { id: "bookings", label: "My bookings" },
];

function BookingThumbnail({ property }) {
  if (property?.images?.length > 0) {
    return (
      <img
        src={property.images[0]}
        alt={property.propertyType}
        className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
      />
    );
  }
  return (
    <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-surface text-muted sm:h-24 sm:w-24">
      <ImageOff size={20} />
    </div>
  );
}

// a placeholder for tabs that have nothing in them yet
function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="mt-8 flex flex-col items-center rounded-3xl bg-surface px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-brand">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-2xl">{title}</h2>
      <div className="mt-2 max-w-sm text-muted">{children}</div>
    </div>
  );
}

function OwnerDashboard() {
  const { user } = useAuth();

  // /dashboard?tab=bookings opens the "My bookings" tab directly
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    TABS.some((tab) => tab.id === tabFromUrl) ? tabFromUrl : "received",
  );

  // ---- Bookings Received ----
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // ---- My Listings ----
  const [listings, setListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState("");

  // ---- My Bookings (as a renter) ----
  const [myBookings, setMyBookings] = useState([]);
  const [myBookingsLoading, setMyBookingsLoading] = useState(true);

  function daysAgo(dateString) {
    if (!dateString) return "";
    const diffMs = Date.now() - new Date(dateString).getTime();
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (days <= 0) return "Listed today";
    if (days === 1) return "Listed 1 day ago";
    return `Listed ${days} days ago`;
  }

  useEffect(() => {
    async function fetchBookings() {
      try {
        const response = await api.get("/api/bookings/received");
        setBookings(response.data);
      } catch (error) {
        console.error("Failed to fetch bookings:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchBookings();
  }, []);

  useEffect(() => {
    async function fetchListings() {
      try {
        const response = await api.get("/api/properties/mine");
        const withLabels = response.data.map((property) => ({
          ...property,
          daysAgoLabel: daysAgo(property.createdAt),
        }));
        setListings(withLabels);
      } catch (error) {
        console.error("Failed to fetch listings:", error);
      } finally {
        setListingsLoading(false);
      }
    }
    fetchListings();
  }, []);

  useEffect(() => {
    async function fetchMyBookings() {
      try {
        const response = await api.get("/api/bookings/mine");
        setMyBookings(response.data);
      } catch (error) {
        console.error("Failed to fetch my bookings:", error);
      } finally {
        setMyBookingsLoading(false);
      }
    }
    fetchMyBookings();
  }, []);

  // ---- Listing management actions ----

  async function toggleAvailability(propertyId, currentValue) {
    setListingsError("");
    try {
      await api.put(`/api/properties/${propertyId}`, {
        isAvailable: !currentValue,
      });
      setListings((prev) =>
        prev.map((property) =>
          property._id === propertyId
            ? { ...property, isAvailable: !currentValue }
            : property,
        ),
      );
    } catch (error) {
      console.error("Failed to update availability:", error);
      setListingsError("Could not update availability. Please try again.");
    }
  }

  async function handleDelete(propertyId) {
    const confirmed = window.confirm(
      "Delete this listing permanently? This cannot be undone.",
    );
    if (!confirmed) return;

    setListingsError("");
    try {
      await api.delete(`/api/properties/${propertyId}`);
      setListings((prev) =>
        prev.filter((property) => property._id !== propertyId),
      );
    } catch (error) {
      console.error("Failed to delete property:", error);
      setListingsError("Could not delete this listing. Please try again.");
    }
  }

  function statusBadgeStyle(status) {
    if (status === "confirmed") return "bg-accent-soft text-accent-dark";
    if (["payment_failed", "cancelled"].includes(status)) {
      return "bg-danger-soft text-danger";
    }
    return "bg-surface text-muted";
  }

  // "2026-12-12T00:00:00Z" -> "12 Dec 2026". Built from the date parts so the
  // day never shifts with the viewer's timezone. Guards against bad/missing.
  function formatDate(dateString) {
    if (!dateString) return "N/A";
    const [year, month, day] = dateString.slice(0, 10).split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  //isActive compares the passed-in tab argument against the component's activeTab state — if they match, it gets the white "selected" pill
  function tabClassName(tab) {
    const isActive = activeTab === tab;
    return `flex-1 rounded-xl px-3 py-2 text-center text-sm leading-tight font-semibold transition-colors sm:flex-none sm:px-5 ${
      isActive ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
    }`;
  }

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "confirmed",
  ).length;

  const stats = [
    { label: "Listings", value: listings.length },
    { label: "Confirmed bookings", value: confirmedCount },
    { label: "My bookings", value: myBookings.length },
  ];

  return (
    <div className="container-page py-10 md:py-14">
      {/* ---- welcome header ---- */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl">
            Welcome back, {user?.name?.split(" ")[0]}
          </h1>
          <p className="mt-2 text-muted">{user?.email}</p>
        </div>
        <Link
          to="/add-property"
          className="btn btn-primary self-start sm:self-auto"
        >
          <Plus size={18} aria-hidden="true" />
          Add a property
        </Link>
      </div>

      {/* ---- quick stats ---- */}
      <dl className="mt-10 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line">
        {stats.map((stat) => (
          <div key={stat.label} className="px-4 py-5 sm:px-6">
            <dt className="text-sm text-muted">{stat.label}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex gap-1 rounded-2xl bg-surface p-1 sm:inline-flex">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
            className={tabClassName(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ---------------- My Listings ---------------- */}
      {activeTab === "listings" && (
        <section>
          {listingsError && (
            <p
              role="alert"
              className="mt-6 rounded-xl bg-danger-soft p-3 text-sm text-danger"
            >
              {listingsError}
            </p>
          )}

          {listingsLoading ? (
            <p className="mt-8 text-muted" role="status">
              Loading your listings...
            </p>
          ) : listings.length === 0 ? (
            <EmptyState icon={BedDouble} title="No listings yet">
              <p>List a room or home and families near AIIMS can book it.</p>
              <Link to="/add-property" className="btn btn-primary mt-6">
                List your place
              </Link>
            </EmptyState>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((property) => {
                return (
                  <article
                    key={property._id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
                  >
                    <div className="relative aspect-[16/10] bg-surface">
                      {property.images && property.images.length > 0 ? (
                        <img
                          src={property.images[0]}
                          alt={property.propertyType}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-muted">
                          <ImageOff size={28} />
                        </div>
                      )}
                      <span
                        className={`chip absolute top-3 left-3 ${
                          property.isAvailable
                            ? "bg-accent-soft text-accent-dark"
                            : "bg-white text-muted"
                        }`}
                      >
                        {property.isAvailable ? "Available" : "Unavailable"}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="text-lg">
                        <Link
                          to={`/properties/${property._id}`}
                          className="hover:text-brand"
                        >
                          {property.propertyType} in {property.location}
                        </Link>
                      </h3>
                      <p className="mt-1 text-sm text-ink">
                        {formatINR(property.pricePerNight)} per night
                      </p>
                      <p className="text-[0.8125rem] text-muted">
                        {property.daysAgoLabel}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                        <Link
                          to={`/edit-property/${property._id}`}
                          className="btn btn-outline btn-sm"
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          onClick={() =>
                            toggleAvailability(
                              property._id,
                              property.isAvailable,
                            )
                          }
                          className="btn btn-outline btn-sm"
                        >
                          {property.isAvailable
                            ? "Mark unavailable"
                            : "Mark available"}
                        </button>
                        <button
                          onClick={() => handleDelete(property._id)}
                          className="btn btn-danger btn-sm"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ---------------- Bookings Received ---------------- */}
      {activeTab === "received" && (
        <section>
          {loading ? (
            <p className="mt-8 text-muted" role="status">
              Loading bookings...
            </p>
          ) : bookings.length === 0 ? (
            <EmptyState icon={Inbox} title="No paid bookings yet">
              <p>When a guest pays for one of your places, it shows up here.</p>
            </EmptyState>
          ) : (
            <ul className="mt-8 flex flex-col gap-4">
              {bookings.map((booking) => (
                <li
                  key={booking._id}
                  className="flex gap-4 rounded-2xl border border-line p-4 sm:p-5"
                >
                  <BookingThumbnail property={booking.property} />

                  <div className="min-w-0 flex-1">
                    {booking.property ? (
                      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                        <div>
                          <h3 className="text-lg">
                            {booking.property.propertyType} in{" "}
                            {booking.property.location}
                          </h3>
                          <p className="mt-1 text-sm text-muted">
                            Booked by {booking.renter.name}
                            {booking.renter.phone && (
                              <>
                                {" "}
                                <a
                                  href={`tel:${booking.renter.phone}`}
                                  className="font-medium text-brand hover:underline"
                                >
                                  {booking.renter.phone}
                                </a>
                              </>
                            )}
                          </p>
                          <p className="mt-1 text-sm text-ink">
                            {formatDate(booking.startDate)} to{" "}
                            {formatDate(booking.endDate)}
                          </p>
                        </div>
                        <span
                          className={`chip ${statusBadgeStyle(booking.status)}`}
                        >
                          {STATUS_LABELS[booking.status] || booking.status}
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm text-muted">
                        Booked by {booking.renter.name}. This listing has since
                        been deleted.
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ---------------- My Bookings (as a renter) ---------------- */}
      {activeTab === "bookings" && (
        <section>
          {myBookingsLoading ? (
            <p className="mt-8 text-muted" role="status">
              Loading your bookings...
            </p>
          ) : myBookings.length === 0 ? (
            <EmptyState icon={CalendarX} title="No stays booked yet">
              <p>
                Your reservations will show up here, with the owner&apos;s
                number once you&apos;ve paid.
              </p>
              <Link to="/properties" className="btn btn-primary mt-6">
                Browse stays
              </Link>
            </EmptyState>
          ) : (
            <ul className="mt-8 flex flex-col gap-4">
              {myBookings.map((booking) => (
                <li
                  key={booking._id}
                  className="flex gap-4 rounded-2xl border border-line p-4 sm:p-5"
                >
                  <BookingThumbnail property={booking.property} />

                  <div className="min-w-0 flex-1">
                    {booking.property ? (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                          <div>
                            <h3 className="text-lg">
                              <Link
                                to={`/properties/${booking.property._id}`}
                                className="hover:text-brand"
                              >
                                {booking.property.propertyType} in{" "}
                                {booking.property.location}
                              </Link>
                            </h3>
                            <p className="mt-1 text-sm text-ink">
                              {formatDate(booking.startDate)} to{" "}
                              {formatDate(booking.endDate)}
                            </p>
                            {booking.amount && (
                              <p className="mt-1 text-sm text-muted">
                                {formatINR(booking.amount)} total (
                                {booking.nights} nights)
                              </p>
                            )}
                          </div>
                          <span
                            className={`chip ${statusBadgeStyle(booking.status)}`}
                          >
                            {STATUS_LABELS[booking.status] || booking.status}
                          </span>
                        </div>

                        {booking.status === "confirmed" && (
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent-soft p-3.5">
                            <p className="flex items-center gap-2 text-sm font-semibold text-accent-dark">
                              <CheckCircle2 size={18} aria-hidden="true" />
                              Booking confirmed. Contact the owner:
                            </p>
                            <a
                              href={`tel:${booking.property.ownerContactNumber}`}
                              className="btn btn-accent btn-sm"
                            >
                              <Phone size={15} aria-hidden="true" />
                              {booking.property.ownerContactNumber}
                            </a>
                          </div>
                        )}

                        {["payment_pending", "payment_failed"].includes(
                          booking.status,
                        ) && (
                          <p className="mt-3 text-sm text-muted">
                            Payment not completed. These dates are not booked
                            yet.
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-muted">
                        This listing is no longer available.
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

export default OwnerDashboard;
