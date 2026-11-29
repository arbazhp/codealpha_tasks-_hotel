package com.aurelia.hotel;

import com.aurelia.hotel.model.Payment;
import com.aurelia.hotel.model.Reservation;
import com.aurelia.hotel.model.Room;
import com.aurelia.hotel.model.RoomCategory;
import com.aurelia.hotel.service.HotelReservationSystem;
import com.aurelia.hotel.service.PaymentProcessor;
import com.aurelia.hotel.storage.HotelFileStorage;
import com.aurelia.hotel.ui.ConsoleApp;
import com.aurelia.hotel.web.WebPortalServer;

import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dataDir = Path.of("data");
        HotelFileStorage storage = new HotelFileStorage(dataDir);
        HotelReservationSystem system = new HotelReservationSystem(storage);

        if (args.length > 0 && "--demo".equalsIgnoreCase(args[0])) {
            runDemo(system, storage);
            return;
        }

        if (args.length > 0 && "--web".equalsIgnoreCase(args[0])) {
            int port = args.length > 1 ? Integer.parseInt(args[1]) : 8080;
            new WebPortalServer(system, storage, port).start();
            return;
        }

        ConsoleApp app = new ConsoleApp(system, storage);
        app.run();
    }

    private static void runDemo(HotelReservationSystem system, HotelFileStorage storage) {
        System.out.println("=== AURELIA GRAND JAVA DEMO ===");
        LocalDate checkIn = LocalDate.now().plusDays(2);
        LocalDate checkOut = LocalDate.now().plusDays(5);

        List<Room> availableSuitesAndDeluxe = system.searchRooms(
                RoomCategory.SUITE, checkIn, checkOut, 2, 0, true, ""
        );
        System.out.println("Available Suite rooms for " + checkIn + " -> " + checkOut + ": " + availableSuitesAndDeluxe.size());
        for (Room r : availableSuitesAndDeluxe) {
            System.out.printf(" - #%s %s ($%.2f/night)%n", r.getRoomNumber(), r.getName(), r.getBaseRate());
        }

        Reservation booking = system.bookRoom(
                "301",
                "Marcus Chen",
                "marcus.chen@example.com",
                "+1 555-0192",
                2,
                checkIn,
                checkOut,
                "Airport transfer at 3 PM",
                new PaymentProcessor.PaymentRequest(
                        Payment.Method.UPI, 0, "", "", "", "", "marcus@okaxis", ""
                )
        );
        System.out.println("\nCreated Booking & Simulated Payment:");
        System.out.println(booking.formatDetails(system.findRoomById(booking.getRoomId()).orElse(null)));

        boolean availableAfterBooking = system.isRoomAvailable("rm-301", checkIn, checkOut);
        System.out.println("\nRoom #301 available for same dates right after booking? " + availableAfterBooking);

        Reservation cancelled = system.cancelReservation(booking.getId(), "Flight rescheduled");
        System.out.println("\nAfter Cancellation & Refund:");
        System.out.println(cancelled.formatDetails(system.findRoomById(cancelled.getRoomId()).orElse(null)));

        boolean availableAfterCancel = system.isRoomAvailable("rm-301", checkIn, checkOut);
        System.out.println("\nRoom #301 available again after cancellation? " + availableAfterCancel);
        System.out.println("Files persisted in: " + storage.getDataDir().toAbsolutePath());
    }
}
