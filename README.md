# GrandStay – Hotel Reservation System

A full-stack hotel reservation and property management system built with **Node.js**, **Express.js**, **SQLite**, **Node.js Streams**, and a **React.js + Vite** dashboard. Developed as a second-year BTech Backend Development Fundamentals academic project.

---

## Project Overview

**GrandStay** streamlines day-to-day hotel operations across multiple properties. It provides a modular REST API backend backed by SQLite for persistent relational storage, atomic transaction handling to prevent double-booking, automated checkout bill generation using Node.js `fs`, monthly room occupancy reporting using a custom Node.js `Transform` stream, and a responsive React management dashboard.

---

## Problem Statement

Manual hotel booking spreadsheets and non-transactional booking forms often lead to:

- Double-booking the same room for overlapping dates.
- Difficulty tracking operational room status (`available`, `occupied`, `maintenance`) across multiple hotels.
- Inconsistent check-in/check-out records and duplicate or missing billing invoices.
- Error-prone monthly occupancy calculations, especially for stays spanning month boundaries.

---

## Objectives

- Build a clean, modular Express.js REST API following separation of concerns (`config`, `routes`, `controllers`, `services`, `streams`).
- Enforce relational integrity and data persistence using SQLite with foreign key constraints.
- Prevent overbooking under concurrent requests using atomic database transactions.
- Automate bill calculation and downloadable `.txt` invoice generation on guest checkout.
- Process stay records efficiently through a custom Node.js `Transform` stream for monthly occupancy reporting.
- Provide an intuitive, responsive React.js management dashboard connected live to the backend API.

---

## Key Features

- **Hotel Management** — Create, view, and update hotel properties (`name`, `address`, `city`, `rating`).
- **Room Type Management** — Define and update room categories (`Standard`, `Deluxe`, `Suite`, etc.) with descriptions and nightly rates.
- **Room Inventory** — Manage rooms across multiple hotels and track operational status (`available`, `occupied`, `maintenance`).
- **Room Availability Filtering** — Search and filter rooms by `hotelName`, `roomType`, `minPrice`, `maxPrice`, date range (`checkIn`, `checkOut`), and sort by `price` or `rating` (`asc`/`desc`).
- **Reservation Booking** — Create date-range reservations with validation and view booking history.
- **Overbooking Prevention** — Atomic `BEGIN IMMEDIATE TRANSACTION` with an in-process mutex queue ensures concurrent booking requests cannot double-book the same room.
- **Reservation Cancellation** — Cancel `confirmed` reservations so cancelled bookings no longer block room availability.
- **Guest Check-In & Check-Out** — Track actual arrival/departure timestamps, prevent duplicate check-in/check-out, and keep room statuses synchronized.
- **Automatic Bill Generation** — Generates exactly one formatted `.txt` bill file in `bills/` on checkout using Node.js `fs`, stores metadata in SQLite, and supports streaming download.
- **Monthly Occupancy Reporting** — Calculates occupied room nights and occupancy percentages grouped by room type, accurately handling stays that cross month boundaries and supporting optional `hotelId` filtering.
- **Custom Node.js Transform Stream** — `OccupancyTransform` processes stay records streamed row-by-row from SQLite through `stream/promises` `pipeline()`.
- **SQLite Database Persistence** — Auto-initializes schema and idempotent sample data on startup without duplicating rows; all records persist across server restarts.
- **Role-Based Dual Login & Separate Portals** — Built-in `scrypt` salted password hashing and signed HMAC tokens power separate **Owner Login** (full management dashboard) and **Customer Login / Sign Up** (room search, booking, reservations & bills).
- **React Dashboard** — Responsive navy-blue sidebar dashboard featuring live KPIs, recent reservations, interactive forms, tables, modals, and Recharts occupancy visualizations.

---

## Technologies Used

### Backend
- **Node.js** (built-in `fs`, `path`, `stream`)
- **Express.js** (`^5.3.0`)
- **SQLite** (`sqlite3 ^6.0.1`)
- **Nodemon** (`^3.1.14`, dev dependency)

### Frontend
- **React.js** + **Vite** (`^8.4.4`)
- **React Router DOM**
- **Lucide React** (icons)
- **Recharts** (occupancy bar charts)
- **Modern CSS** (responsive layout, CSS custom properties)

---

## Project Folder Structure

```text
Hotel-Reservation-System/
├── config/
│   └── database.js              # SQLite connection, schema init, seeding & transaction mutex
├── controllers/
│   ├── authController.js        # Owner/Customer login, registration & token check
│   ├── hotelController.js       # Hotels CRUD logic
│   ├── roomTypeController.js    # Room types CRUD logic
│   ├── roomController.js        # Rooms CRUD, filtering, availability & sorting
│   ├── reservationController.js # Bookings, overlap prevention & cancellations
│   ├── stayController.js        # Check-in & check-out (triggers bill generation)
│   ├── billController.js        # Bill retrieval & streaming file download
│   └── reportController.js      # Monthly occupancy report stream pipeline
├── routes/
│   ├── authRoutes.js            # /auth
│   ├── hotelRoutes.js           # /hotels
│   ├── roomTypeRoutes.js        # /room-types
│   ├── roomRoutes.js            # /rooms
│   ├── reservationRoutes.js     # /reservations
│   ├── stayRoutes.js            # /stays
│   ├── billRoutes.js            # /bills
│   └── reportRoutes.js          # /reports
├── services/
│   └── billService.js           # Night calculation & checkout .txt bill generator
├── streams/
│   └── occupancyTransform.js    # Custom Node.js Transform stream for occupancy reporting
├── bills/                       # Generated checkout bills (.txt files excluded from Git)
├── database/                    # SQLite database directory (hotel.db excluded from Git)
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Fetch client using Vite /api proxy
│   │   ├── context/AuthContext.jsx # Auth state, session persistence & logout
│   │   ├── components/Layout.jsx# Responsive navy sidebar & topbar shell
│   │   ├── pages/
│   │   │   ├── Login.jsx        # Separate Owner & Customer login / sign-up
│   │   │   ├── CustomerPortal.jsx # Customer room search, filter & Book Now modal
│   │   │   ├── Dashboard.jsx    # Owner live KPIs, recent reservations & occupancy chart
│   │   │   ├── Hotels.jsx       # Hotel management page
│   │   │   ├── Rooms.jsx        # Rooms & Room Types management + filters
│   │   │   ├── Reservations.jsx # Booking & cancellation page
│   │   │   ├── Stays.jsx        # Check-In / Check-Out workflows
│   │   │   ├── Bills.jsx        # Bill viewer modal & download links
│   │   │   └── Reports.jsx      # Occupancy report filters, chart & table
│   │   ├── App.jsx              # Client-side routing
│   │   ├── index.css            # Design tokens & responsive styles
│   │   └── main.jsx             # React entry point
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js           # /api -> http://localhost:3000 proxy config
├── app.js                       # Express server entry point
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

---

## System Architecture

```mermaid
flowchart LR
  UI["React Dashboard\n(Vite :5173)"] -->|"/api/* proxy"| API["Express REST API\n(Node.js :3000)"]
  API --> CTRL["Controllers\n& Services"]
  CTRL --> DB[("SQLite\ndatabase/hotel.db")]
  CTRL --> FS["Node.js fs\nbills/*.txt"]
  DB -->|"db.each()"| RS["Readable Stream"]
  RS --> TS["OccupancyTransform\n(Custom Transform Stream)"]
  TS --> WS["Writable Collector"]
  WS --> API
```

---

## Database Design

All six relational tables are automatically created by [config/database.js](config/database.js) on startup with `PRAGMA foreign_keys = ON`.

```mermaid
erDiagram
  HOTELS ||--o{ ROOMS : has
  ROOM_TYPES ||--o{ ROOMS : classifies
  ROOMS ||--o{ RESERVATIONS : booked_in
  RESERVATIONS ||--o| STAYS : becomes
  STAYS ||--o| BILLS : generates
```

| Table | Key Columns | Relationships & Constraints |
|---|---|---|
| `hotels` | `id`, `name`, `address`, `city`, `rating` | `id` PK, `rating` between `0` and `5` |
| `room_types` | `id`, `type_name`, `description`, `price_per_night` | `id` PK, `type_name` `UNIQUE`, `price_per_night > 0` |
| `rooms` | `id`, `hotel_id`, `room_type_id`, `room_number`, `status` | FKs to `hotels` & `room_types`, `UNIQUE(hotel_id, room_number)` |
| `reservations` | `id`, `guest_name`, `room_id`, `check_in_date`, `check_out_date`, `status` | FK to `rooms`, `status` in (`confirmed`, `checked_in`, `checked_out`, `cancelled`) |
| `stays` | `id`, `reservation_id`, `actual_check_in`, `actual_check_out`, `status` | FK to `reservations` (`UNIQUE` — prevents duplicate check-in) |
| `bills` | `id`, `stay_id`, `num_nights`, `nightly_rate`, `total_amount`, `file_path` | FK to `stays` (`UNIQUE` — prevents duplicate bills) |
| `users` | `id`, `name`, `email`, `password_hash`, `role`, `created_at` | `email` `UNIQUE`, `role` in (`owner`, `customer`) |

> **Note:** `database/hotel.db` and generated `bills/*.txt` files are excluded from Git via `.gitignore` for privacy and repository hygiene. When cloned and started, `config/database.js` automatically creates `database/hotel.db` and seeds 3 hotels, 3 room types, and 12 sample rooms without duplicating rows on subsequent restarts.

---

## Custom Node.js Transform Stream

Monthly occupancy reporting (`GET /reports/occupancy?month=YYYY-MM`) is powered by [streams/occupancyTransform.js](streams/occupancyTransform.js):

1. **Readable Stream (`createStaysReadableStream`):** Streams overlapping stay records row-by-row directly from SQLite via `db.each()` in `objectMode`.
2. **Custom Transform Stream (`OccupancyTransform`):**
   - Extends `stream.Transform` with `objectMode: true`.
   - In `_transform()`, clamps each stay's `[check_in_date, check_out_date)` range to the target month `[monthStart, monthEndExclusive)` so stays crossing month boundaries only count nights within the selected month.
   - Groups and accumulates `occupied_room_nights` by `room_type`.
   - In `_flush()`, computes `Occupancy Rate = (Occupied Room Nights / Available Room Nights) * 100` (rounded to 2 decimal places) and pushes each room-type summary object downstream.
3. **Writable Stream + `pipeline()`:** Collects emitted objects and ensures proper backpressure and error handling via `stream/promises` `pipeline()`.

---

## REST API Endpoints

### Health Check
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Returns API status message |

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register a new customer account (`201` / `409` duplicate email) |
| `POST` | `/auth/login` | Sign in as Owner or Customer (`200` / `401` invalid credentials) |
| `GET` | `/auth/me` | Return authenticated user from `Authorization: Bearer <token>` |

### Hotels
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/hotels` | Create a new hotel (`201`) |
| `GET` | `/hotels` | List all hotels (`200`) |
| `GET` | `/hotels/:id` | Get a hotel by ID (`200` / `404`) |
| `PUT` | `/hotels/:id` | Update hotel details (`200`) |

### Room Types
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/room-types` | Create a room type (`201` / `409` duplicate) |
| `GET` | `/room-types` | List all room types (`200`) |
| `PUT` | `/room-types/:id` | Update a room type (`200`) |

### Rooms
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/rooms` | Create a room (`201` / `409` duplicate) |
| `GET` | `/rooms` | List/filter rooms with query params: `hotelName`, `roomType`, `minPrice`, `maxPrice`, `checkIn`, `checkOut`, `sortBy` (`price` \| `rating`), `order` (`asc` \| `desc`) |
| `GET` | `/rooms/:id` | Get a room by ID (`200` / `404`) |
| `PUT` | `/rooms/:id` | Update room details or status (`200`) |

### Reservations
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/reservations` | Create a reservation atomically (`201` / `409` overlap) |
| `GET` | `/reservations` | List all reservations (`200`) |
| `GET` | `/reservations/:id` | Get a reservation by ID (`200` / `404`) |
| `PATCH` | `/reservations/:id/cancel` | Cancel a `confirmed` reservation (`200` / `409`) |

### Stays
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/stays/check-in` | Check in a guest for a `confirmed` reservation (`201` / `409` duplicate) |
| `POST` | `/stays/check-out` | Check out an `active` stay and auto-generate its bill (`200` / `409` duplicate) |
| `GET` | `/stays` | List all stays (`200`) |

### Bills
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/bills` | List all generated bills (`200`) |
| `GET` | `/bills/:id` | Get bill details by ID (`200` / `404`) |
| `GET` | `/bills/:id/download` | Stream and download the checkout `.txt` bill file |

### Reports
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/reports/occupancy?month=YYYY-MM&hotelId=<optional>` | Monthly room occupancy report using `OccupancyTransform` |

---

## Installation Instructions

### Prerequisites
- Node.js (v18+ recommended)
- npm
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/praisy515-ui/--Hotel-Reservation-System.git
cd --Hotel-Reservation-System
```

### 2. Install Backend Dependencies
```bash
npm install
```

### 3. Install Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```

---

## Demo Login Credentials

Default accounts are seeded automatically on first startup (only when the `users` table is empty):

| Portal | Email | Password | Access |
|---|---|---|---|
| **Owner** | `owner@grandstay.com` | `owner123` | Dashboard, Hotels, Rooms, Reservations, Check-In / Check-Out, Bills, Occupancy Reports |
| **Customer** | `customer@grandstay.com` | `customer123` | Browse & Book Rooms, My Reservations, My Bills |

Customers can also create new accounts from the **Customer Login** tab.

---

## Backend Execution Commands

- **Start the backend server:**
  ```bash
  npm start
  ```
- **Start in development mode (auto-reload with Nodemon):**
  ```bash
  npm run dev
  ```
- **Backend URL:** `http://localhost:3000/`

---

## Frontend Execution Commands

- **Start the React + Vite dev server:**
  ```bash
  cd frontend
  npm run dev
  ```
- **Create a production build:**
  ```bash
  cd frontend
  npm run build
  ```
- **Frontend URL:** `http://localhost:5173/`

> **Tip:** Run the backend (`npm start` or `npm run dev`) in one terminal and the frontend (`cd frontend && npm run dev`) in a second terminal so the Vite `/api` proxy connects smoothly to port `3000`.

---

## Project Screenshots

### 1. Dashboard Overview
Live hotel operations summary displaying total hotels, total rooms, available and occupied rooms, reservation count, recent reservations, and the current month's occupancy chart.

![Dashboard Overview](docs/screenshots/dashboard.jpg)

---

### 2. Hotels Management
View all registered hotel properties with address, city, rating, and actions to add or edit hotels.

![Hotels Management](docs/screenshots/hotels.jpg)

---

### 3. Rooms & Availability Filters
Manage room inventory and room types with combined filtering by hotel name, room type, price range, check-in/check-out date availability, and sorting.

![Rooms & Availability Filters](docs/screenshots/rooms.jpg)

---

### 4. Reservations
Create date-range reservations with atomic double-booking prevention, view reservation statuses, and cancel eligible bookings.

![Reservations](docs/screenshots/reservations.jpg)

---

### 5. Check-In / Check-Out
Process guest check-ins for confirmed reservations, check out active stays with automatic bill generation, and review complete stay history.

![Check-In / Check-Out](docs/screenshots/check-in-out.jpg)

---

### 6. Bills & Invoices
Browse all automatically generated checkout bills with quick actions to inspect details or download `.txt` invoices.

![Bills & Invoices](docs/screenshots/bills.jpg)

---

### 7. Bill Details Modal
Detailed breakdown of a generated checkout bill including guest, hotel, room, booked dates, nights, nightly rate, total amount, file path, and direct `.txt` download.

![Bill Details Modal](docs/screenshots/bill-details.jpg)

---

### 8. Occupancy Reports
Monthly room occupancy report powered by the custom Node.js `Transform` stream, featuring month and hotel filters alongside the Recharts bar chart visualization.

![Occupancy Reports](docs/screenshots/occupancy-reports.jpg)

---

## Testing Results

All core backend, streaming, and frontend integration checks were executed and verified:

- **Hotels, Room Types & Rooms CRUD** — Verified `POST`, `GET`, `GET /:id`, `PUT /:id`, and validation error codes (`400`, `404`, `409`).
- **Room Availability Filtering & Sorting** — Verified combined `hotelName`, `roomType`, `minPrice`, `maxPrice`, `checkIn`, `checkOut`, `sortBy`, and `order` queries.
- **No Overbooking & Concurrency** — Verified overlapping bookings return `409`, adjacent non-overlapping bookings return `201`, and concurrent identical bookings via `Promise.all` produce exactly one `201` and one `409`.
- **Cancellation** — Verified cancelling a `confirmed` reservation restores availability for the same dates.
- **Check-In / Check-Out & Duplicate Prevention** — Verified `POST /stays/check-in` (`201`) and `POST /stays/check-out` (`200`) succeed once and reject duplicates with `409`.
- **Automatic Bill Generation** — Verified checkout creates exactly one row in `bills` and saves a unique `.txt` invoice in `bills/` downloadable via `GET /bills/:id/download`.
- **Custom Transform Stream Occupancy Report** — Verified `OccupancyTransform instanceof Transform` (`true`), `_transform()` and `_flush()` execution, cross-month boundary clamping (e.g. `2028-06-28` to `2028-07-02` → June: `3/30 = 10%`, July: `1/31 = 3.23%`), and live SQLite reporting.
- **Database Persistence** — Verified records persist across full server stop and restart.
- **Frontend Build & Proxy Integration** — `npm run build` succeeded cleanly and all 7 React routes and `/api/*` proxy endpoints returned HTTP `200`.

---

## Deployment (Render + Netlify)

### Backend on Render

1. Create a new **Web Service** on [Render](https://render.com/) connected to this GitHub repository (or use the included [`render.yaml`](render.yaml) Blueprint).
2. Configure:
   - **Root Directory:** *(leave blank / repo root)*
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/`
3. Environment Variables:
   - `NODE_ENV=production`
   - `CORS_ORIGIN=https://<your-netlify-site>.netlify.app` *(comma-separated if multiple origins)*
   - `DB_PATH=./database/hotel.db` *(or `/var/data/hotel.db` with a Persistent Disk)*
   - `BILLS_DIR=./bills` *(or `/var/data/bills` with a Persistent Disk)*
4. **Persistent Storage Note:** Render's **Free** tier uses an **ephemeral filesystem** — any SQLite data or generated bill `.txt` files stored on it are reset on redeploy or spin-down restart. For permanent storage, upgrade to a paid Render instance, attach a **Persistent Disk** mounted at `/var/data`, and set `DB_PATH=/var/data/hotel.db` and `BILLS_DIR=/var/data/bills`.

### Frontend on Netlify

1. Create a new site on [Netlify](https://www.netlify.com/) connected to this GitHub repository.
2. Configure:
   - **Base Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
3. Environment Variable:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com` *(no trailing slash)*
4. SPA routing is pre-configured via [`frontend/netlify.toml`](frontend/netlify.toml) and [`frontend/public/_redirects`](frontend/public/_redirects).

---

## Future Enhancements

- Add user authentication and role-based access control (Admin / Receptionist / Guest).
- Support PDF invoice export in addition to `.txt` bills.
- Add automated unit and integration tests (Jest / Supertest).
- Add pagination and CSV export for reservations, bills, and occupancy reports.
- Deploy backend and frontend with cloud hosting and environment-based configuration.

---

## Author Details

- **Author:** R. Praisy
- **Roll Number:** 252U1R5127
- **Department:** CSE (AIDE)
- **University:** Aurora Higher Education and Research Academy
