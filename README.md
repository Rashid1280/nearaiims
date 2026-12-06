# NearAIIMS

A MERN-stack platform connecting patients and families visiting AIIMS Raipur for treatment with owners renting short-term homes nearby — with Razorpay payments in test mode.

<table>
<tr>
<td><img src="docs/screenshots/homepage.png" width="280"><br/><sub>Home page</sub></td>
<td><img src="docs/screenshots/properties-page.png" width="280"><br/><sub>Browse properties</sub></td>
<td><img src="docs/screenshots/property-detail.png" width="280"><br/><sub>Property detail &amp; booking</sub></td>
</tr>
</table>

## Problem

Many patients traveling to AIIMS Raipur for treatment (often for weeks or months) struggle to find affordable, trustworthy short-term housing close to the hospital. NearAIIMS bridges that gap by connecting them directly with local homeowners.

## Features

- User registration and login with JWT-based authentication, stored in httpOnly cookies
- Password hashing with bcrypt
- Property listings with image uploads, stored on Cloudinary
- Search and filter properties by location, property type, and price range
- Plain-language AI search: a Gemini function call fills the existing filters from a sentence; every value is validated in code, the model never touches the database, and search falls back to normal listings if the AI fails (see [AI search](#ai-search))
- Instant reservation flow: a renter reserves dates and pays immediately, no owner approval step — the server recomputes the price, checks for date conflicts against confirmed bookings, and creates a Razorpay order before saving the booking
- Razorpay Checkout integration (test mode), with server-side signature verification before any booking is confirmed
- Idempotent webhook handler for `payment.captured` and `payment.failed` — a closed browser tab, a duplicate delivery, or an out-of-order event can never leave a paid booking unconfirmed or corrupt its state
- A separate `Transaction` collection keeps a full payment history (order created, captured, failed) distinct from each booking's current state
- Owner dashboard with three views: My Listings, Bookings Received (confirmed/paid bookings only), and My Bookings
- Listing management: edit, toggle availability, and delete, each with appropriate confirmation/feedback
- Owner contact number is hidden from public listing views and only revealed to a renter once their booking is confirmed (paid)
- Ownership-based authorization on every protected route (users can only modify their own listings/bookings)
- Centralized error handling via a custom `AppError` class and a single error-handling middleware
- React frontend with client-side routing (React Router)
- Global authentication state via React Context, persisted across page refreshes
- Protected frontend routes that redirect unauthenticated users to login
- Seed script for generating realistic test data, guarded to only ever run against the local development database

## Payments

Payments run entirely in Razorpay **test mode** — no real money moves at any point.

1. A renter picks dates and clicks **Reserve & Pay**. The server recomputes the price from the listing itself (a client-sent amount is never trusted), checks for a date conflict against any _confirmed_ booking, and creates a Razorpay order.
2. Razorpay Checkout opens in the browser, and the renter pays with a test card.
3. On success, the browser calls a `verify` route, which checks the payment's signature and confirms the booking — mainly for fast UI feedback.
4. Independently, Razorpay calls a **webhook** directly on the server for `payment.captured` / `payment.failed`. This is the actual source of truth: even if the renter closes the tab immediately after paying, the webhook alone confirms the booking.
5. Every webhook handler is idempotent, so a duplicate or out-of-order delivery can never corrupt a booking's state — verified by deliberately blocking the `verify` call in the browser and confirming the webhook alone still closes the loop.

<table>
<tr>
<td><img src="docs/screenshots/razorpay-checkout.png" width="260"><br/><sub>Razorpay Checkout (test mode)</sub></td>
<td><img src="docs/screenshots/razorpay-success.png" width="260"><br/><sub>Test payment succeeded</sub></td>
<td><img src="docs/screenshots/booking-confirmed.png" width="260"><br/><sub>Booking confirmed</sub></td>
</tr>
</table>

## AI search

Type what you need in plain language, for example
_"quiet room in Tatibandh under 1000"_. The AI fills in the existing search
filters, and you can edit them before searching.

### How it works

```mermaid
flowchart LR
  A["User sentence"] --> B["POST /api/search/ai"]
  B --> C["Gemini fills a fixed form"]
  C --> D["validateFilters"]
  D --> E["searchProperties"]
  E --> F["Results, filters applied, not applied"]
  C -.->|"AI fails or daily cap reached"| E
```

1. The server sends the sentence to Gemini with one **forced function call**:
   the model can only answer by filling a form with five fields
   (`location`, `propertyType`, `minPrice`, `maxPrice`, `unsupported`).
2. The model's answer is treated as **untrusted input**. `validateFilters`
   checks every field on its own and rebuilds the filters from the valid ones.
3. Only those checked filters reach the existing search function. **The model
   never touches MongoDB.**
4. Wishes that cannot be filtered (quiet, kitchen, 3 weeks) are returned as
   `notApplied` and shown to the user, never silently dropped.

### In the UI

The sentence box sits above the filters on the properties page. The AI fills
the filter boxes so you can see and edit what it understood, anything it could
not filter on is listed as "Could not apply", and if the AI is unavailable a
notice appears while the manual filters keep working.

<img src="docs/screenshots/ai-search.png" width="260"><br/><sub>AI search: the sentence fills the filters, and wishes that cannot be filtered are listed</sub>

### Design decisions

- **Validation in code, not in the prompt.** The prompt asks; the code
  guarantees. Example: a location containing "AIIMS" is ignored, and prices
  above 1,000,000 or a minimum above the maximum are rejected.
- **Graceful fallback.** On a timeout, API error or when the daily cap is
  reached, the route skips the AI and returns all listings. The manual filters
  always work.
- **Limits.** Per-IP rate limit, a daily cap on AI calls, a short timeout, a
  small output cap, and no retry loops.
- **Logging.** One JSON line per search: sentence, filters, latency, tokens,
  result count, and the reason for any fallback. IP addresses are not logged.
- **Privacy.** The sentence is sent to Google's Gemini API. The page tells
  users not to include names or phone numbers.

### Configuration (backend `.env`)

| Variable                 | Purpose                                                                                    | Default                 |
| ------------------------ | ------------------------------------------------------------------------------------------ | ----------------------- |
| `GEMINI_API_KEY`         | Google AI Studio key (server only)                                                         | none                    |
| `GEMINI_MODEL`           | Model code: a Flash-class model with function calling; tested with `gemini-3.1-flash-lite` | `gemini-3.1-flash-lite` |
| `GEMINI_TIMEOUT_MS`      | Timeout for the AI call                                                                    | 6000                    |
| `AI_RATE_LIMIT_PER_HOUR` | AI searches per IP per hour                                                                | 10                      |
| `AI_DAILY_CAP`           | AI calls per day, all users together                                                       | 100                     |
| `TRUST_PROXY_HOPS`       | Number of proxies in front of the server; verify on your host with `DEBUG_IP`              | 1                       |
| `DEBUG_IP`               | `true` logs the client IP the server sees; for checking proxy settings only                | off                     |

**Deploying behind a proxy:** on Render, set `TRUST_PROXY_HOPS=3`. I measured
this with `DEBUG_IP`: requests pass through Cloudflare and Render's own
proxies, so with the default of 1 every visitor appeared as Render's internal
address and shared one rate-limit counter. Locally, the default of 1 is correct.

### Testing

Run these from the `server/` folder.

- `node --test` runs unit tests for the validator. They need no network.
- `node scripts/evalAi.js` runs 25 test sentences through the real model and
  prints availability and accuracy. The set includes Hinglish, "under 2k",
  price ranges, no price, nonsense and prompt-injection attempts.
- `node scripts/tryGemini.js "your sentence"` checks the key and model.

**Results** (25 cases, 3 runs, December 2026):

| Measure                              | Result                                   |
| ------------------------------------ | ---------------------------------------- |
| Accuracy when the model answered     | 92–96% (67 of 72 answered cases correct) |
| Availability (model answered at all) | 70–96%, depending on Google's load       |
| Typical latency                      | about 1–4 seconds                        |
| Tokens per search                    | about 400 in, about 50 out               |

Availability varied between runs, so failures are expected. That is why the
fallback exists.

### Known limitations and next steps

- **Approximate prices** such as "around 1000": the model sometimes returns a
  sensible range and sometimes a single-point range that hides most listings.
- **Prices per week or per month:** the model converts units itself. A cleaner
  design has the model report the unit and the code do the arithmetic.
- **No amenities filter yet**, so "kitchen" or "AC" appear under "not applied".
- Rate-limit and cap counters live in server memory and reset on restart. A
  shared store would make them exact.
- Tested on a free-tier model, which is occasionally slow or unavailable.

## Tech Stack

**Frontend:** React, Vite, React Router, Axios, Context API, Tailwind CSS

**Backend:** Node.js, Express, MongoDB, Mongoose

**Payments:** Razorpay (test mode) — Checkout, signature verification, webhooks

**AI:** Google Gemini API (function calling) — plain-language search

**Auth:** JWT, bcrypt, httpOnly cookies

**File uploads:** Multer, Cloudinary

## Project Structure

```
Near-AIIMS-Fresh/
├── client/              # React frontend (Vite)
│   └── src/
│       ├── context/      # AuthContext — global auth state
│       ├── pages/        # Login, Register, Dashboard, PropertyDetail, Properties (search + AI sentence box), and other route-level pages
│       ├── utils/        # loadRazorpay — loads Razorpay Checkout script on demand
│       └── components/   # Reusable components (e.g. ProtectedRoute)
└── server/               # Express backend
    ├── config/           # Database connection, Cloudinary config, Razorpay config (lazy, test-key-only)
    ├── middleware/       # requireAuth, upload (multer + Cloudinary storage), errorHandler, rateLimit (AI search)
    ├── models/           # User, Property, Booking, Transaction (Mongoose schemas)
    ├── routes/           # authRoutes, propertyRoutes, bookingRoutes, paymentRoutes, webhookRoutes, searchRoutes
    ├── services/         # propertySearch (shared search), validateFilters, extractFilters (Gemini), dailyCap, aiLog
    ├── scripts/          # tryGemini (connection check), evalAi (accuracy evaluation)
    ├── tests/            # validateFilters unit tests, aiCases (evaluation sentences)
    ├── utils/            # AppError, pricing (amounts/date helpers), signature (HMAC verification)
    └── seed.js           # Populates the database with test users, properties, and bookings (dev database only)
```

## Setup

### Prerequisites

- Node.js installed
- A MongoDB Atlas connection string (or local MongoDB instance)
- A Cloudinary account (free tier is sufficient) — needed for image uploads
- A Razorpay account with **test mode** API keys (free, no business verification needed) — needed for payments
- Optional: a Google AI Studio API key (free tier) — needed for AI search; without it, search falls back to normal listings

### Backend

```bash
cd server
npm install
```

Create a `.env` file in `server/` with:

```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
NODE_ENV=development
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.1-flash-lite
GEMINI_TIMEOUT_MS=6000
AI_RATE_LIMIT_PER_HOUR=10
AI_DAILY_CAP=100
```

`RAZORPAY_KEY_ID` must start with `rzp_test_` — the app refuses any other prefix, so a live key can never be used by accident.

AI search needs only `GEMINI_API_KEY`; the other four AI variables are optional and have defaults (see [AI search](#ai-search)).

Run the server:

```bash
npm run dev
```

Optionally, populate the database with test data (creates sample users, properties with real photos, and bookings across every payment status):

```bash
npm run seed
```

The seed script refuses to run against any database except `stayfinder_dev`, as a safeguard against accidentally wiping production data.

For local webhook testing, Razorpay needs a public HTTPS URL. Use a tunnel such as [ngrok](https://ngrok.com) (`ngrok http 5000`) and register the forwarded URL plus `/api/webhooks/razorpay` as a webhook in the Razorpay dashboard (test mode).

### Frontend

```bash
cd client
npm install
npm run dev
```

The frontend runs on Vite's default port (typically `5173`) and talks to the backend at `http://localhost:5000`.

## API Overview

| Method | Route                    | Description                                                                  | Auth required |
| ------ | ------------------------ | ---------------------------------------------------------------------------- | ------------- |
| POST   | `/api/auth/register`     | Create a new user                                                            | No            |
| POST   | `/api/auth/login`        | Log in, sets auth cookie                                                     | No            |
| POST   | `/api/auth/logout`       | Log out, clears auth cookie                                                  | No            |
| GET    | `/api/auth/me`           | Get current logged-in user                                                   | Yes           |
| GET    | `/api/properties`        | List properties, supports filters                                            | No            |
| GET    | `/api/properties/mine`   | List the logged-in user's own listings                                       | Yes           |
| GET    | `/api/properties/:id`    | Get one property (owner's contact number included only if requester owns it) | No            |
| POST   | `/api/properties`        | Create a property listing                                                    | Yes           |
| PUT    | `/api/properties/:id`    | Update a listing (owner only)                                                | Yes           |
| DELETE | `/api/properties/:id`    | Delete a listing (owner only)                                                | Yes           |
| POST   | `/api/search/ai`         | AI search: validated filters from a sentence; falls back to all listings     | No            |
| POST   | `/api/bookings/reserve`  | Reserve dates and create a Razorpay order (recomputes price server-side)     | Yes           |
| GET    | `/api/bookings/mine`     | Bookings made as a renter (owner's contact number included once confirmed)   | Yes           |
| GET    | `/api/bookings/received` | Paid bookings (confirmed/cancelled/refunded) on properties owned             | Yes           |
| POST   | `/api/payments/verify`   | Verify a Razorpay payment signature and confirm the booking                  | Yes           |
| POST   | `/api/webhooks/razorpay` | Razorpay webhook — confirms/fails bookings; signature-checked, idempotent    | No (signed)   |

## Status

Payment integration with Razorpay (test mode) is complete: reserve → pay → verify/webhook → confirmed, with idempotent webhook handling and a full Transaction audit trail. Backend (auth, properties, bookings, payments, Cloudinary image storage) and frontend (auth flow, protected routes, browse/filter, property detail with Razorpay Checkout, full owner dashboard) are complete. AI search (Gemini, validated, rate-limited, with a 25-case evaluation set) is complete.

<table>
<tr>
<td><img src="docs/screenshots/owner-bookings-received.png" width="300"><br/><sub>Owner dashboard — bookings received</sub></td>
<td><img src="docs/screenshots/owner-listings.png" width="300"><br/><sub>Owner dashboard — my listings</sub></td>
</tr>
</table>

## Known Limitations

- Two renters can both start a (separate) payment for the same dates before either pays; only confirmed bookings block dates, so whichever payment is captured first wins. A soft hold on reserved-but-unpaid dates is planned but not yet built.
- A renter who closes the Razorpay popup without paying, or whose payment fails, is left with a `payment_pending` / `payment_failed` booking with no way to retry from the UI yet — a "Pay now" retry route is planned.
- No cancellation or refund flow yet; owners see "Amount earned" for a confirmed booking, but payouts are recorded only, never actually transferred (by design — this project stays entirely in Razorpay test mode).
- AI search has known gaps (approximate prices like "around 1000", per-week prices, no amenities filter); see the [AI search](#ai-search) section.
