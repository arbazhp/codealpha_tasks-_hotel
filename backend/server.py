"""OOP SQLite + JSON File I/O persistence backend for Aurelia Grand Hotel Reservation System."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
DB_PATH = DATA_DIR / "hotel.db"
BOOKINGS_FILE = DATA_DIR / "bookings_export.json"
AVAILABILITY_FILE = DATA_DIR / "availability.json"


def _iso_offset(days: int) -> str:
    return (datetime.now() + timedelta(days=days)).strftime("%Y-%m-%d")


def default_seed_state() -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    rooms = [
        {
            "id": "rm-101",
            "roomNumber": "101",
            "name": "Courtyard Classic Queen",
            "floor": 1,
            "category": "Standard",
            "baseRate": 125,
            "capacity": 2,
            "bedType": "1 Queen Bed",
            "areaSqFt": 310,
            "amenities": ["High-Speed Wi-Fi", "Smart TV", "Work Desk", "Rain Shower"],
            "description": "Quiet garden-facing sanctuary designed for business travelers and weekend escapes.",
            "operationalStatus": "Operational",
        },
        {
            "id": "rm-104",
            "roomNumber": "104",
            "name": "Heritage Twin Standard",
            "floor": 1,
            "category": "Standard",
            "baseRate": 138,
            "capacity": 2,
            "bedType": "2 Twin Beds",
            "areaSqFt": 330,
            "amenities": ["High-Speed Wi-Fi", "Smart TV", "Tea & Coffee Kettle", "In-Room Safe"],
            "description": "Bright dual-bed room featuring acoustic glazing and ergonomic oak furnishings.",
            "operationalStatus": "Operational",
        },
        {
            "id": "rm-202",
            "roomNumber": "202",
            "name": "Skyline Veranda Deluxe",
            "floor": 2,
            "category": "Deluxe",
            "baseRate": 215,
            "capacity": 3,
            "bedType": "1 King Bed",
            "areaSqFt": 450,
            "amenities": ["Private Balcony", "Breakfast Included", "Nespresso Bar", "Soaking Tub"],
            "description": "Corner deluxe room overlooking the city skyline with warm timber paneling and lounge seating.",
            "operationalStatus": "Operational",
        },
        {
            "id": "rm-208",
            "roomNumber": "208",
            "name": "Botanical Terrace Deluxe",
            "floor": 2,
            "category": "Deluxe",
            "baseRate": 235,
            "capacity": 4,
            "bedType": "2 Queen Beds",
            "areaSqFt": 495,
            "amenities": ["Garden Terrace", "Breakfast Included", "Mini Bar", "Dyson Hairdryer"],
            "description": "Spacious family-friendly deluxe room opening directly onto a private landscaped terrace.",
            "operationalStatus": "Operational",
        },
        {
            "id": "rm-301",
            "roomNumber": "301",
            "name": "Aurelia Executive Suite",
            "floor": 3,
            "category": "Suite",
            "baseRate": 390,
            "capacity": 4,
            "bedType": "1 King Bed + Sofa Bed",
            "areaSqFt": 760,
            "amenities": ["Separate Living Room", "Lounge Access", "Airport Transfer", "Jacuzzi Tub"],
            "description": "Signature suite with curated artwork, dining salon, marble bath, and dedicated concierge.",
            "operationalStatus": "Operational",
        },
        {
            "id": "rm-401",
            "roomNumber": "401",
            "name": "Presidential Rooftop Suite",
            "floor": 4,
            "category": "Suite",
            "baseRate": 560,
            "capacity": 6,
            "bedType": "2 King Beds",
            "areaSqFt": 1120,
            "amenities": ["Panoramic Terrace", "Private Butler", "Spa Access", "Private Dining"],
            "description": "Top-floor flagship residence offering 270-degree views, private bar, and wellness suite.",
            "operationalStatus": "Operational",
        },
    ]

    reservations = [
        {
            "id": "RES-2041",
            "roomId": "rm-202",
            "roomNumber": "202",
            "roomName": "Skyline Veranda Deluxe",
            "roomCategory": "Deluxe",
            "guestName": "Elena Vance",
            "guestEmail": "elena.vance@example.com",
            "guestPhone": "+1 555-0148",
            "guestsCount": 2,
            "checkInDate": _iso_offset(1),
            "checkOutDate": _iso_offset(4),
            "pricing": {
                "nights": 3,
                "nightlyRate": 215,
                "subtotal": 645,
                "taxRate": 0.14,
                "taxAmount": 90.3,
                "serviceFee": 54,
                "totalAmount": 789.3,
            },
            "specialRequests": "High floor preferred, feather-free pillows.",
            "status": "Confirmed",
            "payment": {
                "transactionId": "TXN-SEED-9401",
                "authCode": "AUTH-829104",
                "method": "Card",
                "maskedAccount": "•••• •••• •••• 4242",
                "cardHolder": "Elena Vance",
                "amountPaid": 789.3,
                "refundedAmount": 0,
                "status": "Paid",
                "paidAt": now_iso,
            },
            "createdAt": now_iso,
        },
        {
            "id": "RES-2042",
            "roomId": "rm-301",
            "roomNumber": "301",
            "roomName": "Aurelia Executive Suite",
            "roomCategory": "Suite",
            "guestName": "Marcus Chen",
            "guestEmail": "m.chen@example.com",
            "guestPhone": "+1 555-0192",
            "guestsCount": 3,
            "checkInDate": _iso_offset(2),
            "checkOutDate": _iso_offset(5),
            "pricing": {
                "nights": 3,
                "nightlyRate": 390,
                "subtotal": 1170,
                "taxRate": 0.18,
                "taxAmount": 210.6,
                "serviceFee": 75,
                "totalAmount": 1455.6,
            },
            "specialRequests": "Airport pickup at 3:30 PM.",
            "status": "Confirmed",
            "payment": {
                "transactionId": "TXN-SEED-9402",
                "authCode": "AUTH-331094",
                "method": "UPI",
                "maskedAccount": "marcus.chen@okaxis",
                "amountPaid": 1455.6,
                "refundedAmount": 0,
                "status": "Paid",
                "paidAt": now_iso,
            },
            "createdAt": now_iso,
        },
    ]

    return {"rooms": rooms, "reservations": reservations}


class HotelDatabaseRepository:
    """Persists rooms & reservations in SQLite and syncs JSON File I/O snapshots."""

    def __init__(self, db_path: Path = DB_PATH) -> None:
        self.db_path = db_path
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        self._init_schema()
        self._seed_if_empty()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS rooms (
                    id TEXT PRIMARY KEY,
                    room_number TEXT NOT NULL UNIQUE,
                    category TEXT NOT NULL,
                    base_rate REAL NOT NULL,
                    operational_status TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS reservations (
                    id TEXT PRIMARY KEY,
                    room_id TEXT NOT NULL,
                    check_in_date TEXT NOT NULL,
                    check_out_date TEXT NOT NULL,
                    status TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )

    def _seed_if_empty(self) -> None:
        with self._connect() as conn:
            count = conn.execute("SELECT COUNT(*) AS c FROM rooms").fetchone()["c"]
        if count == 0:
            seed = default_seed_state()
            self.save_state(seed["rooms"], seed["reservations"])

    def load_state(self) -> dict[str, Any]:
        with self._connect() as conn:
            room_rows = conn.execute(
                "SELECT payload_json FROM rooms ORDER BY room_number ASC"
            ).fetchall()
            res_rows = conn.execute("SELECT payload_json FROM reservations").fetchall()
        return {
            "rooms": [json.loads(r["payload_json"]) for r in room_rows],
            "reservations": [json.loads(r["payload_json"]) for r in res_rows],
        }

    def save_state(self, rooms: list[dict[str, Any]], reservations: list[dict[str, Any]]) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM rooms")
            conn.execute("DELETE FROM reservations")
            for room in rooms:
                conn.execute(
                    """
                    INSERT INTO rooms (id, room_number, category, base_rate, operational_status, payload_json)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        room["id"],
                        room["roomNumber"],
                        room["category"],
                        float(room["baseRate"]),
                        room["operationalStatus"],
                        json.dumps(room),
                    ),
                )
            for res in reservations:
                conn.execute(
                    """
                    INSERT INTO reservations (id, room_id, check_in_date, check_out_date, status, payload_json)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        res["id"],
                        res["roomId"],
                        res["checkInDate"],
                        res["checkOutDate"],
                        res["status"],
                        json.dumps(res),
                    ),
                )
        self._write_file_snapshots(rooms, reservations)

    def reset(self) -> dict[str, Any]:
        seed = default_seed_state()
        self.save_state(seed["rooms"], seed["reservations"])
        return seed

    def _write_file_snapshots(
        self, rooms: list[dict[str, Any]], reservations: list[dict[str, Any]]
    ) -> None:
        BOOKINGS_FILE.write_text(
            json.dumps(
                {
                    "updatedAt": datetime.now(timezone.utc).isoformat(),
                    "reservations": reservations,
                },
                indent=2,
            ),
            encoding="utf-8",
        )
        AVAILABILITY_FILE.write_text(
            json.dumps(
                {
                    "updatedAt": datetime.now(timezone.utc).isoformat(),
                    "rooms": [
                        {
                            "id": r["id"],
                            "roomNumber": r["roomNumber"],
                            "category": r["category"],
                            "baseRate": r["baseRate"],
                            "operationalStatus": r["operationalStatus"],
                            "activeBookings": [
                                {
                                    "id": b["id"],
                                    "checkInDate": b["checkInDate"],
                                    "checkOutDate": b["checkOutDate"],
                                    "status": b["status"],
                                }
                                for b in reservations
                                if b["roomId"] == r["id"] and b["status"] in ("Confirmed", "Checked-In")
                            ],
                        }
                        for r in rooms
                    ],
                },
                indent=2,
            ),
            encoding="utf-8",
        )


REPO = HotelDatabaseRepository()


class HotelRequestHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: Any) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, PUT, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self._send_json(204, {})

    def do_GET(self) -> None:
        if self.path == "/api/health":
            self._send_json(200, {"status": "ok", "database": str(DB_PATH)})
        elif self.path == "/api/state":
            self._send_json(200, REPO.load_state())
        else:
            self._send_json(404, {"error": "Not found"})

    def do_PUT(self) -> None:
        if self.path != "/api/state":
            self._send_json(404, {"error": "Not found"})
            return
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        payload = json.loads(raw.decode("utf-8"))
        rooms = payload.get("rooms", [])
        reservations = payload.get("reservations", [])
        REPO.save_state(rooms, reservations)
        self._send_json(200, {"saved": True})

    def do_POST(self) -> None:
        if self.path == "/api/reset":
            self._send_json(200, REPO.reset())
        else:
            self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8000), HotelRequestHandler)
    print(f"Aurelia Grand SQLite + File I/O API listening on http://127.0.0.1:8000 (DB: {DB_PATH})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
