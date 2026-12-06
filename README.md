# LuxuryStay Hotel Management System

A role-based Hotel Management System (HMS) for **LuxuryStay Hospitality**, with a React frontend and a **Node.js**, **Express 5**, and **MongoDB (Mongoose)** backend.

## Project Folders

- `client/` — React frontend powered by Vite
- `server/` — Express API and MongoDB connection

## Run the Application

Make sure MongoDB is running and keep the existing `server/.env` MongoDB settings unchanged. Open two terminals from the project root.

**Terminal 1 — backend:**

```powershell
cd .\server
npm install
npm run dev
```

**Terminal 2 — frontend:**

```powershell
cd .\client
npm install
npm run dev
```

Open the frontend URL shown by Vite (normally `http://127.0.0.1:5173`). The frontend proxies API requests to the backend at `http://127.0.0.1:5000`.

---

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 5
- **Database:** MongoDB + Mongoose
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `express-validator`, Token Blacklisting
- **Billing & Communication:** `pdfkit` (PDF Invoice generation), `nodemailer` (Invoice emails)
- **Monitoring & Logging:** `morgan`, `/api/health` database & uptime check
- **Testing:** Built-in Node.js test runner (`node --test`)

---

## Backend Utilities

Run these commands from the `server/` folder:

```powershell
npm test                 # Run automated tests
npm start                # Start backend without nodemon
npm run backup           # Run a database backup
node scripts/createAdmin.js  # Optional: create an initial admin account
```

---

## Role-Based Access Control (RBAC)

| Role | Capabilities |
| :--- | :--- |
| `admin` | Full access: users/roles/status, staff, rooms, bookings, billing, settings, backups, reports, analytics |
| `manager` | Operational management: view users/staff, rooms, bookings, check-in/out, billing, housekeeping, maintenance, reports, analytics |
| `receptionist` | Front desk: guest profiles, bookings, room status, check-in/out, room keys, invoices & payments, service requests |
| `staff` | Operations: view/update housekeeping tasks, update assigned maintenance requests, update room status, manage service requests |
| `guest` | Self-service: profile, preferences, GDPR consent/export/deletion, browse rooms & availability, own bookings, payments, invoices, reviews, service & maintenance requests |

---

## API Endpoints Overview

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a guest account (with optional GDPR consent)
- `POST /api/auth/login` — Login and receive JWT + HTTP-only cookie
- `POST /api/auth/logout` — Revoke current token & clear cookie
- `GET /api/auth/me` — Get current authenticated user profile

### Users, Guests & GDPR Privacy (`/api/users`, `/api/preferences`)
- `GET /api/users/profile` | `PUT /api/users/profile` — View/update own profile
- `PATCH /api/users/change-password` — Change password & invalidate old sessions
- `PATCH /api/users/consent` — Update GDPR consent & data processing purposes
- `GET /api/users/export-data` — Export personal data (GDPR Right of Access)
- `DELETE /api/users/account` — Anonymize & deactivate account (GDPR Right to Erasure)
- `GET /api/preferences` | `PUT /api/preferences` — Manage guest stay preferences
- `GET /api/users/guests` | `POST /api/users/guests` — Manage guest profiles (Staff/Admin)
- `GET /api/users` | `GET /api/users/:id` | `PUT /api/users/:id` — User management
- `PATCH /api/users/:id/role` | `PATCH /api/users/:id/status` — Admin role & status control

### Staff Management (`/api/staff`)
- `POST /api/staff` — Create staff profile + linked user account (maps `Management -> manager`, `Reception -> receptionist`, others -> `staff`)
- `GET /api/staff` | `GET /api/staff/:id` — List/view staff (Admin/Manager)
- `PUT /api/staff/:id` — Update staff details and sync linked user role/status
- `PATCH /api/staff/:id/status` — Activate/deactivate staff without breaking history
- `DELETE /api/staff/:id` — Delete staff & deactivate login

### Room Inventory & Availability (`/api/rooms`)
- `GET /api/rooms` — List rooms (supports `status`, `roomType`, `minPrice`, `maxPrice`, `capacity`, `floor`, `page`, `limit`)
- `GET /api/rooms/availability?checkInDate=...&checkOutDate=...` — Find unbooked rooms for date range
- `GET /api/rooms/:id` — Get single room
- `POST /api/rooms` | `PUT /api/rooms/:id` | `DELETE /api/rooms/:id` — Manage room inventory
- `PATCH /api/rooms/:id/status` — Real-time room status updates (`Available`, `Occupied`, `Reserved`, `Cleaning`, `Maintenance`)

### Reservations, Check-In/Out & Room Keys (`/api/bookings`, `/api/room-keys`)
- `POST /api/bookings` — Create reservation (guest or staff on behalf of guest)
- `GET /api/bookings` | `GET /api/bookings/:id` — View bookings
- `PATCH /api/bookings/:id/confirm` — Confirm pending booking
- `PATCH /api/bookings/:id/assign-room` — Assign/change room
- `PATCH /api/bookings/:id/cancel` — Cancel booking & free reserved room
- `PATCH /api/bookings/:id/checkin` — Check in guest, mark room `Occupied`, auto-issue key (and optionally reallocate room)
- `PATCH /api/bookings/:id/checkout` — Check out guest, mark room `Cleaning`, return keys, auto-create cleaning task & generate final invoice if none exists
- `POST /api/room-keys` | `GET /api/room-keys` | `PATCH /api/room-keys/:id/return` | `PATCH /api/room-keys/:id/lost`

### Billing, Invoicing & Payments (`/api/invoices`, `/api/payments`)
- `POST /api/invoices` — Generate invoice (auto-aggregates booking service requests & system tax rate)
- `GET /api/invoices` | `GET /api/invoices/:id` — View invoices
- `PUT /api/invoices/:id/payment` — Record payment on invoice (syncs Payment & Booking)
- `PUT /api/invoices/:id/cancel` — Cancel unpaid invoice
- `POST /api/invoices/:id/email` — Email invoice to guest
- `GET /api/invoices/:id/print` — Download PDF invoice
- `POST /api/payments` | `GET /api/payments` | `GET /api/payments/:id` | `PATCH /api/payments/:id/refund`

### Housekeeping & Maintenance (`/api/housekeeping`, `/api/maintenance`)
- `POST /api/housekeeping` | `GET /api/housekeeping` | `PUT /api/housekeeping/:id` | `PATCH /api/housekeeping/:id/complete` | `DELETE /api/housekeeping/:id`
- `POST /api/maintenance` | `GET /api/maintenance` | `GET /api/maintenance/:id` | `PUT /api/maintenance/:id/assign` | `PUT /api/maintenance/:id/status` | `DELETE /api/maintenance/:id`

### Services, Feedback, Notifications & Settings (`/api/services`, `/api/service-requests`, `/api/reviews`, `/api/notifications`, `/api/settings`)
- Services catalog & guest service requests (`Room Service`, `Laundry`, `Spa`, `Restaurant`, `Airport Transfer`, `Wake-Up Call`, `Concierge`)
- Guest feedback & ratings (`/api/reviews`)
- Automated & manual notifications (`/api/notifications`)
- Hotel configuration & DB backups (`/api/settings`, `POST /api/settings/backup`, `GET /api/settings/backups`)

### Dashboard, Reports & Analytics (`/api/dashboard`, `/api/reports`, `/api/demand-forecast`, `/api/pricing-analytics`)
- `GET /api/dashboard/stats` | `GET /api/dashboard/recent-bookings`
- `GET /api/reports/{bookings,revenue,occupancy,guests,reviews,services,housekeeping,maintenance}` (supports `?startDate=...&endDate=...`)
- `GET /api/demand-forecast` — 6-month historical trend & next-month demand prediction
- `GET /api/pricing-analytics` — Pricing metrics & occupancy-based dynamic rate recommendations
- `GET /api/health` — API health, MongoDB status & server uptime
