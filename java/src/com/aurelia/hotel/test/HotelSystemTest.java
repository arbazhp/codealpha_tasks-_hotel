package com.aurelia.hotel.test;

import com.aurelia.hotel.model.Payment;
import com.aurelia.hotel.model.Reservation;
import com.aurelia.hotel.model.Room;
import com.aurelia.hotel.model.RoomCategory;
import com.aurelia.hotel.service.HotelReservationSystem;
import com.aurelia.hotel.service.PaymentProcessor;
import com.aurelia.hotel.storage.HotelFileStorage;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

public class HotelSystemTest {
    public static void main(String[] args) throws IOException {
        Path tempDir = Files.createTempDirectory("aurelia-java-test-");
        try {
            HotelFileStorage storage = new HotelFileStorage(tempDir);
            HotelReservationSystem system = new HotelReservationSystem(storage);

            // 1. Verify seeded rooms and OOP categories
            List<Room> rooms = system.getAllRooms();
            assertCondition(rooms.size() == 6, "Expected 6 seeded rooms");
            assertCondition(system.searchRooms(RoomCategory.STANDARD, null, null, 1, 0, false, "").size() == 2, "Expected 2 Standard rooms");
            assertCondition(system.searchRooms(RoomCategory.DELUXE, null, null, 1, 0, false, "").size() == 2, "Expected 2 Deluxe rooms");
            assertCondition(system.searchRooms(RoomCategory.SUITE, null, null, 1, 0, false, "").size() == 2, "Expected 2 Suite rooms");

            // 2. Verify polymorphic pricing across categories
            Room std = system.findRoomByNumber("101").orElseThrow();
            Room suite = system.findRoomByNumber("301").orElseThrow();
            assertCondition(std.getTaxRate() == 0.12, "Standard room tax should be 12%");
            assertCondition(suite.getTaxRate() == 0.18, "Suite room tax should be 18%");

            // 3. Verify booking + card payment simulation + date overlap blocking
            LocalDate in = LocalDate.now().plusDays(10);
            LocalDate out = LocalDate.now().plusDays(13);
            Reservation created = system.bookRoom(
                    "101",
                    "Avery Brooks",
                    "avery@example.com",
                    "+1 555-0177",
                    2,
                    in,
                    out,
                    "Quiet wing",
                    new PaymentProcessor.PaymentRequest(
                            Payment.Method.CARD, 0, "Avery Brooks", "4242424242424242", "09/29", "742", "", ""
                    )
            );
            assertCondition(created.getStatus() == Reservation.Status.CONFIRMED, "Booking should be CONFIRMED");
            assertCondition(created.getPayment().getStatus() == Payment.Status.PAID, "Payment should be PAID");
            assertCondition(!system.isRoomAvailable(std.getId(), in, out), "Room 101 should be unavailable for overlapping dates");
            assertCondition(system.isRoomAvailable(std.getId(), out, out.plusDays(2)), "Same-day turnover should be available");

            // 4. Verify File I/O persistence across a brand new HotelReservationSystem instance
            assertCondition(Files.exists(tempDir.resolve("rooms.csv")), "rooms.csv must exist");
            assertCondition(Files.exists(tempDir.resolve("reservations.csv")), "reservations.csv must exist");
            assertCondition(Files.exists(tempDir.resolve("availability_report.txt")), "availability_report.txt must exist");
            assertCondition(Files.exists(tempDir.resolve("receipt_" + created.getId() + ".txt")), "Receipt file must exist");

            HotelReservationSystem reloaded = new HotelReservationSystem(new HotelFileStorage(tempDir));
            Reservation loadedRes = reloaded.findReservationById(created.getId()).orElseThrow();
            assertCondition("Avery Brooks".equals(loadedRes.getGuestName()), "Reloaded guest name mismatch");
            assertCondition(!reloaded.isRoomAvailable(std.getId(), in, out), "Reloaded instance must keep room blocked");

            // 5. Verify cancellation + refund + availability release
            Reservation cancelled = reloaded.cancelReservation(created.getId(), "Schedule changed");
            assertCondition(cancelled.getStatus() == Reservation.Status.CANCELLED, "Status must be CANCELLED");
            assertCondition(cancelled.getPayment().getRefundedAmount() == cancelled.getPayment().getAmountPaid(), "Full refund expected >24h out");
            assertCondition(reloaded.isRoomAvailable(std.getId(), in, out), "Room 101 must reopen after cancellation");

            // 6. Verify room management (add, rate update, maintenance)
            reloaded.addRoom("501", "Skyline Loft", 5, RoomCategory.DELUXE, 260, 2, "1 King Bed", 500, List.of("Balcony"), "Loft room");
            reloaded.setRoomOperationalStatus("501", Room.OperationalStatus.MAINTENANCE);
            assertCondition(!reloaded.isRoomAvailable("rm-501", in, out), "Maintenance room must not be bookable");

            System.out.println("ALL JAVA HOTEL RESERVATION SYSTEM TESTS PASSED!");
        } finally {
            try (var stream = Files.walk(tempDir)) {
                stream.sorted((a, b) -> b.compareTo(a)).forEach(p -> {
                    try {
                        Files.deleteIfExists(p);
                    } catch (IOException ignored) {
                    }
                });
            }
        }
    }

    private static void assertCondition(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError("Assertion failed: " + message);
        }
    }
}
