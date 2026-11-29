package com.aurelia.hotel.service;

import com.aurelia.hotel.model.Payment;
import com.aurelia.hotel.model.Reservation;
import com.aurelia.hotel.model.Room;
import com.aurelia.hotel.model.RoomCategory;
import com.aurelia.hotel.storage.HotelRepository;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Core OOP coordinator for searching rooms, checking date-range availability,
 * booking with payment simulation, cancelling reservations, and managing inventory.
 */
public class HotelReservationSystem {
    private final HotelRepository repository;
    private final List<Room> rooms = new ArrayList<>();
    private final List<Reservation> reservations = new ArrayList<>();

    public HotelReservationSystem(HotelRepository repository) {
        this.repository = repository;
        reload();
    }

    public void reload() {
        HotelRepository.HotelData data = repository.load();
        rooms.clear();
        rooms.addAll(data.rooms());
        reservations.clear();
        reservations.addAll(data.reservations());
    }

    public List<Room> getAllRooms() {
        return rooms.stream()
                .sorted(Comparator.comparing(Room::getRoomNumber))
                .toList();
    }

    public List<Reservation> getAllReservations() {
        return reservations.stream()
                .sorted(Comparator.comparing(Reservation::getCreatedAt).reversed())
                .toList();
    }

    public Optional<Room> findRoomByNumber(String roomNumber) {
        return rooms.stream()
                .filter(r -> r.getRoomNumber().equalsIgnoreCase(roomNumber.trim()))
                .findFirst();
    }

    public Optional<Room> findRoomById(String roomId) {
        return rooms.stream().filter(r -> r.getId().equals(roomId)).findFirst();
    }

    public Optional<Reservation> findReservationById(String reservationId) {
        return reservations.stream()
                .filter(r -> r.getId().equalsIgnoreCase(reservationId.trim()))
                .findFirst();
    }

    public boolean isRoomAvailable(String roomId, LocalDate checkIn, LocalDate checkOut) {
        Optional<Room> roomOpt = findRoomById(roomId);
        if (roomOpt.isEmpty() || !roomOpt.get().isOperational()) {
            return false;
        }
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            return false;
        }
        return reservations.stream()
                .noneMatch(res -> res.getRoomId().equals(roomId) && res.overlaps(checkIn, checkOut));
    }

    public List<Room> searchRooms(
            RoomCategory category,
            LocalDate checkIn,
            LocalDate checkOut,
            int guests,
            double maxNightlyRate,
            boolean onlyAvailable,
            String keyword
    ) {
        String q = keyword == null ? "" : keyword.trim().toLowerCase();
        return getAllRooms().stream()
                .filter(r -> category == null || r.getCategory() == category)
                .filter(r -> r.getCapacity() >= guests)
                .filter(r -> maxNightlyRate <= 0 || r.getBaseRate() <= maxNightlyRate)
                .filter(r -> !onlyAvailable || isRoomAvailable(r.getId(), checkIn, checkOut))
                .filter(r -> {
                    if (q.isEmpty()) return true;
                    String haystack = (r.getRoomNumber() + " " + r.getName() + " " + r.getCategory().getLabel()
                            + " " + r.getBedType() + " " + String.join(" ", r.getAmenities())).toLowerCase();
                    return haystack.contains(q);
                })
                .toList();
    }

    public Reservation bookRoom(
            String roomNumber,
            String guestName,
            String guestEmail,
            String guestPhone,
            int guestsCount,
            LocalDate checkIn,
            LocalDate checkOut,
            String specialRequests,
            PaymentProcessor.PaymentRequest paymentInput
    ) {
        Room room = findRoomByNumber(roomNumber)
                .orElseThrow(() -> new IllegalArgumentException("Room #" + roomNumber + " not found."));
        if (!room.isOperational()) {
            throw new IllegalStateException("Room #" + roomNumber + " is currently under maintenance.");
        }
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        if (guestsCount < 1 || guestsCount > room.getCapacity()) {
            throw new IllegalArgumentException("Room #" + roomNumber + " accommodates up to " + room.getCapacity() + " guests.");
        }
        if (guestName == null || guestName.isBlank() || guestEmail == null || guestEmail.isBlank()) {
            throw new IllegalArgumentException("Guest name and email are required.");
        }
        if (!isRoomAvailable(room.getId(), checkIn, checkOut)) {
            throw new IllegalStateException("Room #" + roomNumber + " is already booked for " + checkIn + " to " + checkOut + ".");
        }

        int nights = (int) ChronoUnit.DAYS.between(checkIn, checkOut);
        Room.PriceBreakdown pricing = room.calculatePricing(nights);

        PaymentProcessor.PaymentRequest chargedRequest = new PaymentProcessor.PaymentRequest(
                paymentInput.method(),
                pricing.totalAmount(),
                paymentInput.cardHolder(),
                paymentInput.cardNumber(),
                paymentInput.expiry(),
                paymentInput.cvv(),
                paymentInput.upiId(),
                paymentInput.bankName()
        );
        Payment payment = PaymentProcessor.authorize(chargedRequest);

        Reservation reservation = new Reservation(
                nextReservationId(),
                room.getId(),
                room.getRoomNumber(),
                room.getName(),
                room.getCategory(),
                guestName.trim(),
                guestEmail.trim(),
                (guestPhone == null || guestPhone.isBlank()) ? "Not provided" : guestPhone.trim(),
                guestsCount,
                checkIn,
                checkOut,
                pricing,
                specialRequests,
                Reservation.Status.CONFIRMED,
                payment,
                Instant.now(),
                null,
                ""
        );

        reservations.add(reservation);
        persist();
        repository.exportReceipt(reservation, room);
        return reservation;
    }

    public double previewRefundAmount(String reservationId) {
        Reservation reservation = findReservationById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found: " + reservationId));
        double rate = findRoomById(reservation.getRoomId())
                .map(r -> r.getRefundRate(reservation.hoursUntilCheckIn()))
                .orElse(1.0);
        return Room.roundCurrency(reservation.getPayment().getAmountPaid() * rate);
    }

    public Reservation cancelReservation(String reservationId, String reason) {
        Reservation reservation = findReservationById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found: " + reservationId));
        double refund = previewRefundAmount(reservationId);
        reservation.cancel(refund, reason);
        persist();
        findRoomById(reservation.getRoomId()).ifPresent(room -> repository.exportReceipt(reservation, room));
        return reservation;
    }

    public Reservation checkInReservation(String reservationId) {
        Reservation reservation = findReservationById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reservation not found: " + reservationId));
        reservation.checkIn();
        persist();
        return reservation;
    }

    public Room addRoom(
            String roomNumber,
            String name,
            int floor,
            RoomCategory category,
            double baseRate,
            int capacity,
            String bedType,
            int areaSqFt,
            List<String> amenities,
            String description
    ) {
        if (findRoomByNumber(roomNumber).isPresent()) {
            throw new IllegalArgumentException("Room #" + roomNumber + " already exists.");
        }
        Room room = Room.create(
                "rm-" + roomNumber.trim(),
                roomNumber.trim(),
                name.trim(),
                floor,
                category,
                baseRate,
                capacity,
                bedType.trim(),
                areaSqFt,
                amenities,
                description.trim(),
                Room.OperationalStatus.OPERATIONAL
        );
        rooms.add(room);
        persist();
        return room;
    }

    public Room updateRoomRate(String roomNumber, double newRate) {
        Room room = findRoomByNumber(roomNumber)
                .orElseThrow(() -> new IllegalArgumentException("Room #" + roomNumber + " not found."));
        room.setBaseRate(newRate);
        persist();
        return room;
    }

    public Room setRoomOperationalStatus(String roomNumber, Room.OperationalStatus status) {
        Room room = findRoomByNumber(roomNumber)
                .orElseThrow(() -> new IllegalArgumentException("Room #" + roomNumber + " not found."));
        room.setOperationalStatus(status);
        persist();
        return room;
    }

    private void persist() {
        repository.save(rooms, reservations);
    }

    private String nextReservationId() {
        int max = 2040;
        for (Reservation r : reservations) {
            if (r.getId().startsWith("RES-")) {
                try {
                    max = Math.max(max, Integer.parseInt(r.getId().substring(4)));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return "RES-" + (max + 1);
    }
}
