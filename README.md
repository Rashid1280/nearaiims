# NearAIIMS

A MERN-stack platform connecting patients and families visiting AIIMS Raipur for treatment with owners renting short-term homes nearby, with Razorpay payments in test mode.

**Live demo:** [nearaiims.vercel.app](https://nearaiims.vercel.app)
The backend runs on a free server, so the first load can take about a minute.

## Screenshots

<table>
<tr>
<td width="33%" align="center"><img src="docs/screenshots/homepage.png" width="100%" alt="Home page"><br><sub>Home page</sub></td>
<td width="33%" align="center"><img src="docs/screenshots/properties-page.png" width="100%" alt="Browse properties page"><br><sub>Browse properties</sub></td>
<td width="33%" align="center"><img src="docs/screenshots/property-detail.png" width="100%" alt="Property detail and booking page"><br><sub>Property detail &amp; booking</sub></td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center"><img src="docs/screenshots/owner-bookings-received.png" width="100%" alt="Owner dashboard showing bookings received"><br><sub>Owner dashboard: bookings received</sub></td>
<td width="50%" align="center"><img src="docs/screenshots/owner-listings.png" width="100%" alt="Owner dashboard showing my listings"><br><sub>Owner dashboard: my listings</sub></td>
</tr>
</table>

## Problem

Many patients traveling to AIIMS Raipur for treatment (often for weeks or months) struggle to find affordable, trustworthy short-term housing close to the hospital. NearAIIMS bridges that gap by connecting them directly with local homeowners.

## Features

### Renters

- Search and filter properties by location, property type and price range
- Plain-language [AI search](#ai-search) that fills the filters from a sentence
- Instant reservation: reserve dates and pay immediately, with no owner approval step
- Owner contact number revealed only after the booking is confirmed (paid)
- A "My Bookings" view of all bookings made

### Owners

- Property listings with image uploads, stored on Cloudinary
- Dashboard with My Listings, Bookings Received (confirmed/paid only) and My Bookings
- Edit, delete and toggle availability of listings, with confirmation and feedback

### Payments

- Razorpay Checkout (test mode) with server-side signature verification before any booking is confirmed
- Server recomputes the price and checks for date conflicts against confirmed bookings before creating an order
- Idempotent webhook handler for `payment.captured` and `payment.failed`
- A separate `Transaction` collection keeps the payment history (order created, captured, failed)

### Security and architecture

- Email/password or Google sign-in, with JWT sessions in httpOnly cookies
- Password hashing with bcrypt
- Ownership-based authorization: users can only modify their own listings and bookings
- Centralized error handling with a custom `AppError` class and one error middleware
- React Router, protected routes, and global auth state with Context that persists across refreshes
- Seed script guarded to run only against the development database

## Tech Stack

| Layer        | Tools                                                       |
| ------------ | ----------------------------------------------------------- |
| Frontend     | React, Vite, React Router, Axios, Context API, Tailwind CSS |
| Backend      | Node.js, Express, MongoDB, Mongoose                         |
| Auth         | JWT, bcrypt, Google Sign-In, httpOnly cookies               |
| Payments     | Razorpay (test mode): Checkout, signatures, webhooks        |
| AI           | Google Gemini API (function calling)                        |
| File uploads | Multer, Cloudinary                                          |

## Sign In

Users can sign up with email and password, or use **Continue with Google**. Google returns a signed ID token to the browser, and the server verifies it before starting a session.

<p align="center">
<img src="docs/screenshots/auth-google.png" width="600" alt="Login page with Continue with Google"><br><sub>Login page with Continue with Google</sub>
</p>

## Payments

Payments run entirely in Razorpay **test mode**. No real money moves at any point.

1. A renter picks dates and clicks **Reserve & Pay**. The server recomputes the price from the listing (a client-sent amount is never trusted), checks for a date conflict against any _confirmed_ booking, and creates a Razorpay order.
2. Razorpay Checkout opens in the browser, and the renter pays with a test card.
3. On success, the browser calls a `verify` route, which checks the payment signature and confirms the booking, mainly for fast UI feedback.
4. Independently, Razorpay calls a **webhook** on the server for `payment.captured` / `payment.failed`. This is the source of truth: even if the renter closes the tab right after paying, the webhook confirms the booking.
5. The webhook handler is idempotent, so a duplicate or out-of-order delivery does not corrupt a booking's state. I verified the webhook path by blocking the `verify` call in the browser and confirming that the webhook alone completes the booking.

<table>
<tr>
<td width="33%" align="center"><img src="docs/screenshots/razorpay-checkout.png" width="100%" alt="Razorpay Checkout in test mode"><br><sub>Razorpay Checkout (test mode)</sub></td>
<td width="33%" align="center"><img src="docs/screenshots/razorpay-success.png" width="100%" alt="Successful test payment"><br><sub>Test payment succeeded</sub></td>
<td width="33%" align="center"><img src="docs/screenshots/booking-confirmed.png" width="100%" alt="Confirmed booking"><br><sub>Booking confirmed</sub></td>
</tr>
</table>

## AI Search

Type what you need in plain language, for example _"quiet room in Tatibandh under 1000"_. The AI fills in the existing search filters, and you can edit them before searching.

<p align="center">
<img src="docs/screenshots/ai-search.png" width="600" alt="AI search filling the filters and listing wishes it could not apply"><br><sub>The sentence fills the filters, and unsupported wishes are listed</sub>
</p>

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

1. The server sends the sentence to Gemini with one **forced function call**: the model can only answer by filling a form with five fields (`location`, `propertyType`, `minPrice`, `maxPrice`, `unsupported`).
2. The model's answer is treated as **untrusted input**. `validateFilters` checks every field and rebuilds the filters from the valid ones.
3. Only those checked filters reach the search function. **The model never touches MongoDB.**
4. Wishes that cannot be filtered (quiet, kitchen, 3 weeks) are returned as `notApplied` and shown to the user as "Could not apply".

### Design decisions

- **Validation in code, not in the prompt.** For example, a location containing "AIIMS" is ignored, and prices above 1,000,000 or a minimum above the maximum are rejected.
- **Graceful fallback.** On a timeout, API error or daily cap, the route skips the AI and returns all listings. Manual filters keep working.
- **Limits.** Per-IP rate limit, a daily cap on AI calls, a short timeout, a small output cap and no retry loops.
- **Logging.** One JSON line per search: sentence, filters, latency, tokens, result count and any fallback reason. IP addresses are not logged.
- **Privacy.** The sentence is sent to Google's Gemini API.

### Configuration (backend `.env`)

| Variable                 | Purpose                                                | Default                 |
| ------------------------ | ------------------------------------------------------ | ----------------------- |
| `GEMINI_API_KEY`         | Google AI Studio key (server only)                     | none                    |
| `GEMINI_MODEL`           | Flash-class model with function calling                | `gemini-3.1-flash-lite` |
| `GEMINI_TIMEOUT_MS`      | Timeout for the AI call                                | 6000                    |
| `AI_RATE_LIMIT_PER_HOUR` | AI searches per IP per hour                            | 10                      |
| `AI_DAILY_CAP`           | AI calls per day, all users together                   | 100                     |
| `TRUST_PROXY_HOPS`       | Number of proxies in front of the server               | 1                       |
| `DEBUG_IP`               | `true` logs the client IP, for checking proxy settings | off                     |

**Deploying behind a proxy:** on Render, set `TRUST_PROXY_HOPS=3`. I measured this with `DEBUG_IP`: requests pass through Cloudflare and Render's own proxies, so with the default of 1 every visitor shared one rate-limit counter. Locally, 1 is correct.

### Testing

Run these from the `server/` folder:

- `node --test` runs unit tests for the validator (no network needed).
- `node scripts/evalAi.js` runs 25 test sentences through the real model, including Hinglish, "under 2k", price ranges, nonsense and prompt-injection attempts.
- `node scripts/tryGemini.js "your sentence"` checks the key and model.

**Results** (25 cases, 3 runs, December 2026):

| Measure                          | Result               |
| -------------------------------- | -------------------- |
| Accuracy when the model answered | 93% (67 of 72 cases) |
| Typical latency                  | about 1–4 seconds    |
| Tokens per search                | about 400 in, 50 out |

The free-tier model is occasionally slow or unavailable, which is why the fallback exists.

## Setup

### Prerequisites

- Node.js
- A MongoDB Atlas connection string (or a local MongoDB instance)
- A Cloudinary account (free tier), for image uploads
- Razorpay **test mode** API keys
- A Google OAuth client ID (Web application). Add `http://localhost:5173` and your live site URL under **Authorized JavaScript origins**
- Optional: a Google AI Studio API key for AI search

### Clone

```bash
git clone https://github.com/Rashid1280/nearaiims.git
cd nearaiims
```

### Backend

```bash
cd server
npm install
```

Create a `.env` file in `server/`:

```
MONGO_URI=mongodb://localhost:27017/stayfinder_dev
JWT_SECRET=your_jwt_secret
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_client_id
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

`RAZORPAY_KEY_ID` must start with `rzp_test_`; the app refuses any other prefix, so a live key cannot be used by accident.

```bash
npm run dev
```

Optionally, add test data (sample users, properties and bookings):

```bash
npm run seed
```

The seed script refuses to run against any database except `stayfinder_dev`.

For local webhook testing, use a tunnel such as [ngrok](https://ngrok.com) (`ngrok http 5000`) and register the forwarded URL plus `/api/webhooks/razorpay` in the Razorpay dashboard (test mode).

### Frontend

In a second terminal, from the project root:

```bash
cd client
npm install
```

Create a `.env` file in `client/`:

```
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

`VITE_GOOGLE_CLIENT_ID` must match `GOOGLE_CLIENT_ID` on the server.

```bash
npm run dev
```

The frontend usually runs on `http://localhost:5173`.

## API Overview

| Method | Route                              | Description                                      | Auth        |
| ------ | ---------------------------------- | ------------------------------------------------ | ----------- |
| POST   | `/api/auth/register`               | Create a new user                                | No          |
| POST   | `/api/auth/login`                  | Log in, sets auth cookie                         | No          |
| POST   | `/api/auth/google`                 | Verify a Google ID token, sets auth cookie       | No          |
| POST   | `/api/auth/logout`                 | Log out, clears auth cookie                      | No          |
| GET    | `/api/auth/me`                     | Get the current user                             | Yes         |
| GET    | `/api/properties`                  | List properties, supports filters                | No          |
| GET    | `/api/properties/mine`             | List your own listings                           | Yes         |
| GET    | `/api/properties/:id`              | Get one property (contact number only for owner) | No          |
| POST   | `/api/properties`                  | Create a listing                                 | Yes         |
| PUT    | `/api/properties/:id`              | Update a listing (owner only)                    | Yes         |
| DELETE | `/api/properties/:id`              | Delete a listing (owner only)                    | Yes         |
| GET    | `/api/properties/:id/availability` | Confirmed date ranges for the calendar           | No          |
| POST   | `/api/search/ai`                   | Filters from a sentence, with fallback           | No          |
| POST   | `/api/bookings/reserve`            | Reserve dates and create a Razorpay order        | Yes         |
| GET    | `/api/bookings/mine`               | Your bookings (contact number once confirmed)    | Yes         |
| GET    | `/api/bookings/received`           | Paid bookings on your properties                 | Yes         |
| POST   | `/api/payments/verify`             | Verify payment signature and confirm booking     | Yes         |
| POST   | `/api/webhooks/razorpay`           | Razorpay webhook (signature-checked, idempotent) | No (signed) |

## Project Structure

```
nearaiims/
├── client/              # React frontend (Vite)
│   └── src/
│       ├── context/     # AuthContext (global auth state)
│       ├── pages/       # Route-level pages
│       ├── utils/       # loadRazorpay (loads Checkout script on demand)
│       └── components/  # Reusable components (e.g. ProtectedRoute)
└── server/              # Express backend
    ├── config/          # Database, Cloudinary, Razorpay (test keys only)
    ├── middleware/      # requireAuth, upload, errorHandler, rateLimit
    ├── models/          # User, Property, Booking, Transaction
    ├── routes/          # auth, property, booking, payment, webhook, search
    ├── services/        # propertySearch, validateFilters, extractFilters, dailyCap, aiLog
    ├── scripts/         # tryGemini, evalAi
    ├── tests/           # validator unit tests, AI evaluation cases
    ├── utils/           # AppError, pricing, signature
    └── seed.js          # Test data (dev database only)
```

## Known Limitations

- Two renters can currently pay for the same dates and both be confirmed: dates are checked when reserving, but not again when payment is confirmed. A fix is planned.
- A closed Razorpay popup or failed payment leaves a `payment_pending` / `payment_failed` booking with no retry from the UI yet.
- No cancellation or refund flow yet. Owner payouts are recorded only, never transferred (the project stays in test mode), and the dashboard does not yet show owner earnings.
