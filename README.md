# Aurelia Grand — Hotel Reservation System (React + TypeScript + OOP)

A Hotel Reservation System built with **React + TypeScript (`.tsx`)**, **Object-Oriented Programming (OOP)**, and **Database + File I/O persistence**.

## Implemented Features

- **Search, Book & Manage Rooms**: Filter by check-in/check-out date availability, guest capacity, nightly budget, keyword, and room category (`src/App.tsx`, `src/components/RoomCard.tsx`).
- **Room Categorization (OOP Inheritance)**: Abstract `Room` base class extended by `StandardRoom`, `DeluxeRoom`, and `SuiteRoom` (`src/models/Room.ts`) with category-specific tax rates, service fees, perks, and cancellation policies.
- **Make & Cancel Reservations**: Two-step reservation workflow (`src/components/BookingModal.tsx`), date-overlap validation (`Reservation.overlaps`), check-in support, and policy-based refund calculation on cancellation (`src/components/BookingDetailsModal.tsx`).
- **Payment Simulation & Booking Details View**: Interactive checkout supporting Card, UPI, and NetBanking with validation, transaction authorization IDs, auth codes, printable invoice receipt, and refund ledger (`src/models/Payment.ts`).
- **OOP + Database / File I/O**:
  - **Client Database**: Browser **IndexedDB** (`IndexedDBAdapter`) with `localStorage` fallback plus JSON Snapshot & CSV File I/O export/import (`src/services/StorageEngine.ts`).
  - **Optional Local SQLite + Disk File I/O Server**: Pure Python 3 backend (`backend/server.py`) persisting to `data/hotel.db` (SQLite) and `data/bookings_export.json` / `data/availability.json`.

## Running the Project

### 1. Frontend (React + TSX + Vite)
```bash
npm install
npm run dev
```

### 2. Optional Python SQLite + File I/O Backend
```bash
python3 backend/server.py
```
When the backend is running on `http://127.0.0.1:8000`, the React app automatically switches from IndexedDB to the SQLite + File I/O API via `/api`.
