import { useState, useEffect } from "react";
import api from "../api/axios";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  BedDouble,
  CheckCircle2,
  ChevronLeft,
  CircleAlert,
  Hospital,
  LayoutDashboard,
  MapPin,
} from "lucide-react";
import { loadRazorpay } from "../utils/loadRazorpay";
import AuthForm from "../components/AuthForm";
import { Link } from "react-router-dom";
import { DayPicker } from "@daypicker/react";
import "@daypicker/react/style.css";
import { AMENITIES } from "../constants";
import { formatINR, formatKm } from "../utils/format";

//takes dates from range and return a string
function toApiDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
//opposite of toApiDateString because calendar library needs real Date objects to know which days to grey out
function parseApiDate(isoString) {
  const [year, month, day] = isoString.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function countNights(from, to) {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}
// turns a Date object into a readable string for display, e.g. "10 Dec 2026"
function formatDisplayDate(date) {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function PropertyDetail() {
  const { id } = useParams();
  const [property, setProperty] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [bookingStatus, setBookingStatus] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [range, setRange] = useState();
  const [bookedRanges, setBookedRanges] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [activeImage, setActiveImage] = useState(0); // which photo is shown large
  const startDate = range?.from ? toApiDateString(range.from) : "";
  const endDate = range?.to ? toApiDateString(range.to) : "";

  const { user } = useAuth();

  useEffect(() => {
    async function fetchProperty() {
      try {
        const response = await api.get(`/api/properties/${id}`);
        setProperty(response.data);
        setLoadError("");
      } catch (error) {
        console.error("Failed to fetch property:", error);
        const status = error.response?.status;
        setLoadError(
          status === 400 || status === 404
            ? "This property could not be found."
            : "Could not load this property. Please try again.",
        );
      }
    }

    fetchProperty();
  }, [id]);

  async function fetchAvailability() {
    try {
      const response = await api.get(`/api/properties/${id}/availability`);
      setBookedRanges(response.data);
    } catch (error) {
      console.error("Failed to fetch availability:", error);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAvailability();
  }, [id]);

  if (loadError) {
    return (
      <div className="container-page py-24 text-center">
        <p className="text-lg text-muted">{loadError}</p>
        <Link to="/properties" className="btn btn-primary mt-6">
          Browse stays
        </Link>
      </div>
    );
  }

  if (!property) {
    // grey shapes in the same layout as the finished page
    return (
      <div className="container-page py-10" role="status">
        <span className="sr-only">Loading stay...</span>
        <div className="skeleton h-10 w-2/3" />
        <div className="skeleton mt-4 h-5 w-1/3" />
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="skeleton aspect-[16/10] rounded-3xl" />
          <div className="skeleton h-96 rounded-3xl" />
        </div>
      </div>
    );
  }

  const {
    propertyType,
    location,
    address,
    pricePerNight,
    distanceFromAiimsKm,
    description,
    images,
    owner,
    amenities,
  } = property;

  const hasDistance =
    distanceFromAiimsKm !== undefined && distanceFromAiimsKm !== null;
  const isOwnListing = Boolean(user && owner && user.id === owner._id);

  const nights =
    range?.from && range?.to && range.from.getTime() !== range.to.getTime()
      ? countNights(range.from, range.to)
      : 0;
  const estimatedTotal = nights * pricePerNight;

  async function handleBookingSubmit(e) {
    e.preventDefault();
    if (
      !range?.from ||
      !range?.to ||
      range.from.getTime() === range.to.getTime()
    ) {
      setBookingError("Please select both a check-in and check-out date.");
      setBookingStatus("error");
      return;
    }
    if (!user) {
      setAuthMode("login");
      setShowAuthForm(true);
      return;
    }
    setBookingError("");
    setSubmitting(true);

    try {
      const { data } = await api.post("/api/bookings/reserve", {
        propertyId: id,
        startDate,
        endDate,
      });

      let paid = false;
      let failureReason = "";

      const Razorpay = await loadRazorpay();
      const popup = new Razorpay({
        key: data.keyId,
        order_id: data.orderId,
        amount: data.amountInPaise,
        currency: "INR",
        name: "NearAIIMS",
        description: `${propertyType} in ${location}`,
        prefill: { name: user.name, email: user.email },
        handler: (response) => {
          paid = true;
          handlePaymentSuccess(response);
        },
        modal: {
          ondismiss: () => {
            if (paid) return;
            setBookingError(
              failureReason ||
                "Payment was not completed. Your dates are not booked yet.",
            );
            setBookingStatus("error");
          },
        },
      });
      popup.on("payment.failed", (response) => {
        failureReason = response.error.description;
      });
      popup.open();
    } catch (error) {
      setBookingError(
        error.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
      setBookingStatus("error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePaymentSuccess(response) {
    setSubmitting(true);
    try {
      await api.post("/api/payments/verify", {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      await fetchAvailability();
      setBookingStatus("success");
      setRange(undefined);
    } catch {
      setBookingError(
        "Your payment went through, but we could not confirm the booking yet. Please check My Bookings in a minute.",
      );
      setBookingStatus("error");
    } finally {
      setSubmitting(false);
    }
  }

  //brings the form back after a successful booking
  function handleBookAnother() {
    setBookingStatus("");
    setBookingError("");
  }

  function handleAuthSuccess() {
    setShowAuthForm(false);
  }

  function handleSwitchAuthMode() {
    setAuthMode((mode) => (mode === "login" ? "register" : "login"));
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const disabledRanges = bookedRanges.map((booked) => {
    const from = parseApiDate(booked.startDate);
    const to = parseApiDate(booked.endDate);
    to.setDate(to.getDate() - 1);
    return { from, to };
  });

  const hasOnlyCheckIn =
    range?.from && (!range?.to || range.from.getTime() === range.to.getTime());

  let checkoutBlock = null;
  if (hasOnlyCheckIn) {
    // find the nearest booking after my check-in, disable days after it
    const upcomingStarts = bookedRanges
      .map((booked) => parseApiDate(booked.startDate))
      .filter((start) => start > range.from)
      .sort((a, b) => a - b);
    if (upcomingStarts.length > 0) {
      checkoutBlock = { after: upcomingStarts[0] };
    }
  }
  const allDisabled = checkoutBlock
    ? [{ before: today }, ...disabledRanges, checkoutBlock]
    : [{ before: today }, ...disabledRanges];

  return (
    <div className="container-page py-8 md:py-10">
      <Link
        to="/properties"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronLeft size={18} aria-hidden="true" />
        All stays
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        {/* ---- left column: what and where ---- */}
        <div>
          <h1 className="text-3xl sm:text-4xl">
            {propertyType} in {location}
          </h1>
          <p className="mt-3 flex items-start gap-2 text-muted">
            <MapPin size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            {address}
          </p>
          {hasDistance && (
            <span className="chip mt-3 bg-sun-soft text-sun-ink">
              <Hospital size={14} aria-hidden="true" />
              {formatKm(distanceFromAiimsKm)} km from AIIMS
            </span>
          )}

          {/* gallery: one large photo, thumbnails switch it */}
          <div className="mt-8">
            {images && images.length > 0 ? (
              <>
                <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-surface sm:aspect-[16/10]">
                  <img
                    src={images[activeImage] ?? images[0]}
                    alt={`${propertyType} photo ${activeImage + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                {images.length > 1 && (
                  <ul className="-mx-1 mt-2 grid grid-cols-4 gap-3 p-1 sm:grid-cols-6">
                    {images.map((img, index) => (
                      <li key={index}>
                        <button
                          type="button"
                          onClick={() => setActiveImage(index)}
                          aria-label={`Show photo ${index + 1}`}
                          aria-current={index === activeImage}
                          className={`block aspect-[4/3] w-full overflow-hidden rounded-xl ring-2 ring-offset-2 transition ${
                            index === activeImage
                              ? "ring-brand"
                              : "opacity-75 ring-transparent hover:opacity-100"
                          }`}
                        >
                          <img
                            src={img}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-3xl bg-surface text-muted">
                <BedDouble size={36} aria-hidden="true" />
                <span>No photos yet</span>
              </div>
            )}
          </div>

          <div className="mt-10 flex items-center gap-4 border-y border-line py-5">
            <span
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-mist font-display text-lg font-semibold text-brand"
              aria-hidden="true"
            >
              {owner?.name?.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="font-medium text-ink">
                Listed by {owner?.name || "the owner"}
              </p>
              <p className="text-sm text-muted">
                Their phone number is shared once your booking is confirmed.
              </p>
            </div>
          </div>

          <section className="mt-10">
            <h2 className="text-2xl">About this place</h2>
            <p className="mt-3 max-w-prose text-[1.0625rem] leading-relaxed text-ink">
              {description}
            </p>
          </section>

          {amenities && amenities.length > 0 && (
            <section className="mt-10">
              <h2 className="text-2xl">Amenities</h2>
              <ul className="mt-4 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                {amenities.map((amenity) => {
                  const display = AMENITIES[amenity];
                  const Icon = display?.Icon;
                  return (
                    <li
                      key={amenity}
                      className="flex items-center gap-3 border-b border-line py-3.5"
                    >
                      {Icon && (
                        <Icon
                          size={20}
                          className="text-brand"
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-medium text-ink">
                        {display?.label || amenity}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* ---- right column: booking panel, stays in view while scrolling ---- */}
        <aside
          id="book"
          className="scroll-mt-24 rounded-3xl border border-line bg-white p-6 shadow-float lg:sticky lg:top-24 lg:self-start"
        >
          {isOwnListing ? (
            <div className="py-2 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mist text-brand">
                <LayoutDashboard size={26} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-2xl">This is your listing</h2>
              <p className="mt-2 text-muted">
                You can&apos;t book your own place. Manage pricing, availability
                and bookings from your dashboard.
              </p>
              <Link to="/dashboard" className="btn btn-primary mt-6 w-full">
                Go to dashboard
              </Link>
            </div>
          ) : showAuthForm ? (
            <div>
              <h2 className="text-2xl">
                {authMode === "login"
                  ? "Log in to reserve"
                  : "Create your account"}
              </h2>
              <p className="mt-1.5 mb-5 text-sm text-muted">
                Your dates are saved.{" "}
                {authMode === "login" ? "Log in" : "Sign up"} to continue.
              </p>
              <AuthForm
                mode={authMode}
                compact
                onSwitchMode={handleSwitchAuthMode}
                onSuccess={handleAuthSuccess}
              />
              <button
                type="button"
                onClick={() => setShowAuthForm(false)}
                className="mt-3 w-full text-center text-sm text-muted transition-colors hover:text-ink"
              >
                Back to dates
              </button>
            </div>
          ) : bookingStatus === "success" ? (
            <div className="py-2 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent">
                <CheckCircle2 size={30} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-2xl">Booking confirmed</h2>
              <p className="mt-2 text-muted">
                Your payment was received. The owner&apos;s phone number is
                waiting for you in My Bookings.
              </p>
              <Link
                to="/dashboard?tab=bookings"
                className="btn btn-primary mt-6 w-full"
              >
                View my booking
              </Link>
              <button
                onClick={handleBookAnother}
                className="btn btn-outline mt-3 w-full"
              >
                Book another stay
              </button>
            </div>
          ) : (
            <form onSubmit={handleBookingSubmit}>
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-semibold tabular-nums">
                  {formatINR(pricePerNight)}
                </span>
                <span className="text-muted">per night</span>
              </p>

              <div className="mt-5 grid grid-cols-2 divide-x divide-line overflow-hidden rounded-xl border border-line">
                <div className="px-3.5 py-2.5">
                  <div className="text-xs font-semibold text-ink">Check-in</div>
                  <div
                    className={`mt-0.5 text-[0.9375rem] ${range?.from ? "text-ink" : "text-muted"}`}
                  >
                    {range?.from ? formatDisplayDate(range.from) : "Add date"}
                  </div>
                </div>
                <div className="px-3.5 py-2.5">
                  <div className="text-xs font-semibold text-ink">
                    Check-out
                  </div>
                  <div
                    className={`mt-0.5 text-[0.9375rem] ${range?.to && range.from.getTime() !== range.to.getTime() ? "text-ink" : "text-muted"}`}
                  >
                    {range?.to && range.from.getTime() !== range.to.getTime()
                      ? formatDisplayDate(range.to)
                      : "Add date"}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-center">
                <DayPicker
                  className="cal"
                  mode="range"
                  selected={range}
                  onSelect={setRange}
                  excludeDisabled
                  disabled={allDisabled}
                  classNames={{
                    disabled: "rdp-disabled line-through cursor-not-allowed",
                  }}
                />
              </div>

              {nights > 0 && (
                <div className="mt-4 flex items-start justify-between gap-4 border-t border-line pt-4">
                  <div>
                    <p className="font-semibold text-ink">
                      Total for {nights} {nights === 1 ? "night" : "nights"}
                    </p>
                    <p className="text-sm text-muted">
                      {formatINR(pricePerNight)} × {nights}
                    </p>
                  </div>
                  <p className="font-display text-xl font-semibold tabular-nums">
                    {formatINR(estimatedTotal)}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-accent mt-5 min-h-12 w-full text-base"
              >
                {submitting ? "Reserving..." : "Reserve & Pay"}
              </button>

              {bookingStatus === "error" && (
                <p
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-xl bg-danger-soft p-3 text-sm text-danger"
                >
                  <CircleAlert
                    size={16}
                    className="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  {bookingError}
                </p>
              )}

              <p className="mt-4 text-center text-[0.8125rem] text-muted">
                Pay online with Razorpay. The owner&apos;s number is shared once
                payment is confirmed.
              </p>
            </form>
          )}
        </aside>
      </div>

      {/* phone only: price and a shortcut to the booking panel, stays at the bottom of the screen */}
      {!isOwnListing && (
        <div className="sticky bottom-0 z-30 -mx-5 mt-10 border-t border-line bg-white/95 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <p>
              <span className="font-display text-xl font-semibold tabular-nums">
                {formatINR(pricePerNight)}
              </span>{" "}
              <span className="text-sm text-muted">per night</span>
            </p>
            <a href="#book" className="btn btn-accent">
              Check dates
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default PropertyDetail;
