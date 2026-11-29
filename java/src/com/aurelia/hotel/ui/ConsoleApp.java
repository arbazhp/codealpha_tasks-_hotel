package com.aurelia.hotel.ui;

import com.aurelia.hotel.model.Payment;
import com.aurelia.hotel.model.Reservation;
import com.aurelia.hotel.model.Room;
import com.aurelia.hotel.model.RoomCategory;
import com.aurelia.hotel.service.HotelReservationSystem;
import com.aurelia.hotel.service.PaymentProcessor;
import com.aurelia.hotel.storage.HotelFileStorage;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.List;
import java.util.Scanner;

public class ConsoleApp {
    private final HotelReservationSystem system;
    private final HotelFileStorage storage;
    private final Scanner scanner;

    public ConsoleApp(HotelReservationSystem system, HotelFileStorage storage) {
        this.system = system;
        this.storage = storage;
        this.scanner = new Scanner(System.in);
    }

    public void run() {
        boolean running = true;
        while (running) {
            printMenu();
            String choice = prompt("Select option");
            try {
                switch (choice) {
                    case "1" -> handleSearchRooms();
                    case "2" -> handleBookRoom();
                    case "3" -> handleViewBookingDetails();
                    case "4" -> handleListReservations();
                    case "5" -> handleCancelReservation();
                    case "6" -> handleCheckIn();
                    case "7" -> handleManageRooms();
                    case "8" -> handleShowStoragePaths();
                    case "0" -> {
                        running = false;
                        System.out.println("Goodbye! All bookings saved to " + storage.getDataDir());
                    }
                    default -> System.out.println("Invalid option. Please choose 0-8.");
                }
            } catch (Exception ex) {
                System.out.println("[Error] " + ex.getMessage());
            }
        }
    }

    private void printMenu() {
        System.out.println("\n================ AURELIA GRAND HOTEL SYSTEM ================");
        System.out.println("1. Search & Check Room Availability");
        System.out.println("2. Make a Reservation (with Payment Simulation)");
        System.out.println("3. View Booking Details & Payment Receipt");
        System.out.println("4. List All Reservations");
        System.out.println("5. Cancel Reservation (with Policy Refund)");
        System.out.println("6. Check In Guest");
        System.out.println("7. Manage Rooms (Add / Update Rate / Maintenance)");
        System.out.println("8. Show Database / File I/O Paths");
        System.out.println("0. Exit");
        System.out.println("============================================================");
    }

    private void handleSearchRooms() {
        String catInput = prompt("Category (All / Standard / Deluxe / Suite) [All]");
        RoomCategory category = (catInput.isBlank() || catInput.equalsIgnoreCase("All"))
                ? null
                : RoomCategory.fromString(catInput);

        LocalDate checkIn = promptDate("Check-in date (YYYY-MM-DD)", LocalDate.now().plusDays(1));
        LocalDate checkOut = promptDate("Check-out date (YYYY-MM-DD)", checkIn.plusDays(2));
        int guests = promptInt("Minimum guests", 1);
        double maxRate = promptDouble("Max nightly rate (0 for no limit)", 0);
        boolean onlyAvailable = prompt("Only available rooms? (y/n) [n]").equalsIgnoreCase("y");
        String keyword = prompt("Keyword (optional)");

        List<Room> results = system.searchRooms(category, checkIn, checkOut, guests, maxRate, onlyAvailable, keyword);
        int nights = (int) Math.max(1, ChronoUnit.DAYS.between(checkIn, checkOut));

        System.out.printf("%nFound %d room(s) for %s -> %s (%d nights):%n", results.size(), checkIn, checkOut, nights);
        System.out.println("--------------------------------------------------------------------------------");
        for (Room room : results) {
            boolean avail = system.isRoomAvailable(room.getId(), checkIn, checkOut);
            String status = !room.isOperational() ? "MAINTENANCE" : (avail ? "AVAILABLE" : "BOOKED");
            Room.PriceBreakdown quote = room.calculatePricing(nights);
            System.out.printf("Rm #%-4s | %-25s | %-8s | $%6.2f/night | Quote: $%7.2f | %s%n",
                    room.getRoomNumber(), room.getName(), room.getCategory().getLabel(),
                    room.getBaseRate(), quote.totalAmount(), status);
            System.out.printf("         Capacity: %d | %s | Perks: %s%n",
                    room.getCapacity(), room.getBedType(), String.join(", ", room.getCategoryPerks()));
        }
    }

    private void handleBookRoom() {
        String roomNumber = prompt("Enter Room Number to book (e.g. 101, 208, 401)");
        Room room = system.findRoomByNumber(roomNumber)
                .orElseThrow(() -> new IllegalArgumentException("Room #" + roomNumber + " not found."));

        LocalDate checkIn = promptDate("Check-in date (YYYY-MM-DD)", LocalDate.now().plusDays(1));
        LocalDate checkOut = promptDate("Check-out date (YYYY-MM-DD)", checkIn.plusDays(2));
        if (!system.isRoomAvailable(room.getId(), checkIn, checkOut)) {
            throw new IllegalStateException("Room #" + roomNumber + " is unavailable for " + checkIn + " to " + checkOut);
        }

        int nights = (int) ChronoUnit.DAYS.between(checkIn, checkOut);
        Room.PriceBreakdown pricing = room.calculatePricing(nights);
        System.out.printf("%nQuote for Room #%s (%s): %d nights | Subtotal $%.2f | Tax $%.2f | Fee $%.2f | Total $%.2f%n",
                room.getRoomNumber(), room.getCategory().getLabel(), nights,
                pricing.subtotal(), pricing.taxAmount(), pricing.serviceFee(), pricing.totalAmount());
        System.out.println("Cancellation Policy: " + room.getCancellationPolicy());

        String guestName = prompt("Guest Full Name");
        String guestEmail = prompt("Guest Email");
        String guestPhone = prompt("Guest Phone");
        int guestsCount = promptInt("Number of Guests", 1);
        String requests = prompt("Special Requests (optional)");

        System.out.println("\n--- Payment Simulation ---");
        Payment.Method method = Payment.Method.fromString(prompt("Method (Card / UPI / NetBanking) [Card]", "Card"));
        String cardHolder = "";
        String cardNumber = "";
        String expiry = "";
        String cvv = "";
        String upiId = "";
        String bankName = "";

        switch (method) {
            case CARD -> {
                cardHolder = prompt("Cardholder Name", guestName);
                cardNumber = prompt("Card Number (13-19 digits)");
                expiry = prompt("Expiry (MM/YY)");
                cvv = prompt("CVV (3-4 digits)");
            }
            case UPI -> upiId = prompt("UPI ID (e.g. name@okaxis)");
            case NET_BANKING -> bankName = prompt("Bank Name", "Horizon National Bank");
        }

        System.out.println("Authorizing payment with gateway...");
        Reservation reservation = system.bookRoom(
                roomNumber,
                guestName,
                guestEmail,
                guestPhone,
                guestsCount,
                checkIn,
                checkOut,
                requests,
                new PaymentProcessor.PaymentRequest(
                        method, pricing.totalAmount(), cardHolder, cardNumber, expiry, cvv, upiId, bankName
                )
        );
        System.out.println("Booking Confirmed! Receipt exported to " + storage.getDataDir());
        System.out.println(reservation.formatDetails(room));
    }

    private void handleViewBookingDetails() {
        String id = prompt("Enter Booking ID (e.g. RES-2041)");
        Reservation res = system.findReservationById(id)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found: " + id));
        Room room = system.findRoomById(res.getRoomId()).orElse(null);
        System.out.println(res.formatDetails(room));
    }

    private void handleListReservations() {
        List<Reservation> list = system.getAllReservations();
        System.out.printf("%nTotal Reservations: %d%n", list.size());
        System.out.println("--------------------------------------------------------------------------------");
        for (Reservation r : list) {
            System.out.printf("%-9s | Rm #%-4s (%-8s) | %-18s | %s -> %s | $%7.2f | %s%n",
                    r.getId(), r.getRoomNumber(), r.getRoomCategory().getLabel(),
                    r.getGuestName(), r.getCheckInDate(), r.getCheckOutDate(),
                    r.getPayment().getAmountPaid(), r.getStatus().getLabel());
        }
    }

    private void handleCancelReservation() {
        String id = prompt("Enter Booking ID to cancel");
        double refund = system.previewRefundAmount(id);
        System.out.printf("Policy refund preview for %s: $%.2f%n", id, refund);
        if (!prompt("Confirm cancellation? (y/n)").equalsIgnoreCase("y")) {
            System.out.println("Cancellation aborted.");
            return;
        }
        String reason = prompt("Reason", "Cancelled by guest");
        Reservation cancelled = system.cancelReservation(id, reason);
        Room room = system.findRoomById(cancelled.getRoomId()).orElse(null);
        System.out.println(cancelled.formatDetails(room));
    }

    private void handleCheckIn() {
        String id = prompt("Enter Booking ID to check in");
        Reservation updated = system.checkInReservation(id);
        System.out.printf("Checked in %s into Room #%s (%s).%n",
                updated.getGuestName(), updated.getRoomNumber(), updated.getId());
    }

    private void handleManageRooms() {
        System.out.println("a) Add New Room   b) Update Nightly Rate   c) Toggle Maintenance");
        String sub = prompt("Choice");
        switch (sub.toLowerCase()) {
            case "a" -> {
                String num = prompt("Room Number");
                String name = prompt("Room Title");
                int floor = promptInt("Floor", 2);
                RoomCategory cat = RoomCategory.fromString(prompt("Category (Standard / Deluxe / Suite)"));
                double rate = promptDouble("Nightly Rate ($)", 150);
                int cap = promptInt("Guest Capacity", 2);
                String bed = prompt("Bed Type", "1 Queen Bed");
                int area = promptInt("Area (sq ft)", 350);
                String am = prompt("Amenities (comma-separated)", "Wi-Fi, Smart TV");
                String desc = prompt("Description", "Comfortable accommodation");
                List<String> amenities = Arrays.stream(am.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
                Room added = system.addRoom(num, name, floor, cat, rate, cap, bed, area, amenities, desc);
                System.out.println("Added Room #" + added.getRoomNumber() + " (" + added.getCategory().getLabel() + ").");
            }
            case "b" -> {
                String num = prompt("Room Number");
                double rate = promptDouble("New Nightly Rate ($)", 180);
                Room updated = system.updateRoomRate(num, rate);
                System.out.printf("Updated Room #%s rate to $%.2f/night.%n", updated.getRoomNumber(), updated.getBaseRate());
            }
            case "c" -> {
                String num = prompt("Room Number");
                Room room = system.findRoomByNumber(num)
                        .orElseThrow(() -> new IllegalArgumentException("Room #" + num + " not found."));
                Room.OperationalStatus next = room.isOperational()
                        ? Room.OperationalStatus.MAINTENANCE
                        : Room.OperationalStatus.OPERATIONAL;
                system.setRoomOperationalStatus(num, next);
                System.out.printf("Room #%s status is now %s.%n", room.getRoomNumber(), next.name());
            }
            default -> System.out.println("Unknown sub-option.");
        }
    }

    private void handleShowStoragePaths() {
        System.out.println("File I/O Directory   : " + storage.getDataDir().toAbsolutePath());
        System.out.println("Rooms CSV            : " + storage.getDataDir().resolve("rooms.csv").toAbsolutePath());
        System.out.println("Reservations CSV     : " + storage.getDataDir().resolve("reservations.csv").toAbsolutePath());
        System.out.println("Availability Report  : " + storage.getDataDir().resolve("availability_report.txt").toAbsolutePath());
    }

    private String prompt(String label) {
        System.out.print(label + ": ");
        return scanner.nextLine().trim();
    }

    private String prompt(String label, String defaultValue) {
        System.out.print(label + " [" + defaultValue + "]: ");
        String input = scanner.nextLine().trim();
        return input.isEmpty() ? defaultValue : input;
    }

    private int promptInt(String label, int defaultValue) {
        String raw = prompt(label, String.valueOf(defaultValue));
        return Integer.parseInt(raw);
    }

    private double promptDouble(String label, double defaultValue) {
        String raw = prompt(label, String.valueOf(defaultValue));
        return Double.parseDouble(raw);
    }

    private LocalDate promptDate(String label, LocalDate defaultValue) {
        String raw = prompt(label, defaultValue.toString());
        return LocalDate.parse(raw);
    }
}
