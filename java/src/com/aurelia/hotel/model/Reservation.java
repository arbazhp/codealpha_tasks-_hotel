package com.aurelia.hotel.model;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public class Reservation {
    public enum Status {
        CONFIRMED("Confirmed"),
        CHECKED_IN("Checked-In"),
        CANCELLED("Cancelled");

        private final String label;

        Status(String label) {
            this.label = label;
        }

        public String getLabel() {
            return label;
        }

        public static Status fromString(String value) {
            for (Status status : values()) {
                if (status.name().equalsIgnoreCase(value.trim())
                        || status.label.equalsIgnoreCase(value.trim())) {
                    return status;
                }
            }
            throw new IllegalArgumentException("Unknown reservation status: " + value);
        }
    }

    private final String id;
    private final String roomId;
    private final String roomNumber;
    private final String roomName;
    private final RoomCategory roomCategory;
    private final String guestName;
    private final String guestEmail;
    private final String guestPhone;
    private final int guestsCount;
    private final LocalDate checkInDate;
    private final LocalDate checkOutDate;
    private final Room.PriceBreakdown pricing;
    private final String specialRequests;
    private Status status;
    private final Payment payment;
    private final Instant createdAt;
    private Instant cancelledAt;
    private String cancellationReason;

    public Reservation(
            String id,
            String roomId,
            String roomNumber,
            String roomName,
            RoomCategory roomCategory,
            String guestName,
            String guestEmail,
            String guestPhone,
            int guestsCount,
            LocalDate checkInDate,
            LocalDate checkOutDate,
            Room.PriceBreakdown pricing,
            String specialRequests,
            Status status,
            Payment payment,
            Instant createdAt,
            Instant cancelledAt,
            String cancellationReason
    ) {
        this.id = id;
        this.roomId = roomId;
        this.roomNumber = roomNumber;
        this.roomName = roomName;
        this.roomCategory = roomCategory;
        this.guestName = guestName;
        this.guestEmail = guestEmail;
        this.guestPhone = guestPhone;
        this.guestsCount = guestsCount;
        this.checkInDate = checkInDate;
        this.checkOutDate = checkOutDate;
        this.pricing = pricing;
        this.specialRequests = specialRequests == null ? "" : specialRequests;
        this.status = status;
        this.payment = payment;
        this.createdAt = createdAt;
        this.cancelledAt = cancelledAt;
        this.cancellationReason = cancellationReason == null ? "" : cancellationReason;
    }

    public boolean isActive() {
        return status == Status.CONFIRMED || status == Status.CHECKED_IN;
    }

    public boolean overlaps(LocalDate startDate, LocalDate endDate) {
        if (!isActive()) {
            return false;
        }
        return checkInDate.isBefore(endDate) && startDate.isBefore(checkOutDate);
    }

    public long hoursUntilCheckIn() {
        LocalDateTime checkInTime = LocalDateTime.of(checkInDate, LocalTime.of(14, 0));
        return Duration.between(LocalDateTime.now(), checkInTime).toHours();
    }

    public void checkIn() {
        if (status != Status.CONFIRMED) {
            throw new IllegalStateException("Only confirmed reservations can be checked in.");
        }
        status = Status.CHECKED_IN;
    }

    public void cancel(double refundAmount, String reason) {
        if (status == Status.CANCELLED) {
            throw new IllegalStateException("Reservation is already cancelled.");
        }
        status = Status.CANCELLED;
        cancelledAt = Instant.now();
        cancellationReason = (reason == null || reason.isBlank()) ? "Cancelled by guest" : reason.trim();
        payment.applyRefund(refundAmount);
    }

    public String formatDetails(Room room) {
        StringBuilder sb = new StringBuilder();
        sb.append("============================================================\n");
        sb.append(String.format(" BOOKING DETAILS & RECEIPT : %s [%s]%n", id, status.getLabel()));
        sb.append("============================================================\n");
        sb.append(String.format(" Guest        : %s (%s | %s)%n", guestName, guestEmail, guestPhone));
        sb.append(String.format(" Guests Count : %d%n", guestsCount));
        sb.append(String.format(" Room         : #%s - %s (%s)%n", roomNumber, roomName, roomCategory.getLabel()));
        sb.append(String.format(" Stay Dates   : %s -> %s (%d nights)%n", checkInDate, checkOutDate, pricing.nights()));
        if (!specialRequests.isBlank()) {
            sb.append(String.format(" Requests     : %s%n", specialRequests));
        }
        if (room != null) {
            sb.append(String.format(" Perks        : %s%n", String.join(", ", room.getCategoryPerks())));
        }
        sb.append("------------------------------------------------------------\n");
        sb.append(String.format(" Room Subtotal ($%.2f x %d) : $%.2f%n", pricing.nightlyRate(), pricing.nights(), pricing.subtotal()));
        sb.append(String.format(" Occupancy Tax (%.0f%%)          : $%.2f%n", pricing.taxRate() * 100, pricing.taxAmount()));
        sb.append(String.format(" Service Fee                   : $%.2f%n", pricing.serviceFee()));
        sb.append(String.format(" Total Paid                    : $%.2f%n", payment.getAmountPaid()));
        sb.append("------------------------------------------------------------\n");
        sb.append(String.format(" Payment Method : %s (%s)%n", payment.getMethod().getLabel(), payment.getMaskedAccount()));
        sb.append(String.format(" Transaction ID : %s | Auth: %s%n", payment.getTransactionId(), payment.getAuthCode()));
        sb.append(String.format(" Payment Status : %s%n", payment.getStatus().getLabel()));
        if (status == Status.CANCELLED) {
            sb.append(String.format(" Cancelled At   : %s%n", cancelledAt));
            sb.append(String.format(" Reason         : %s%n", cancellationReason));
            sb.append(String.format(" Refund Issued  : $%.2f%n", payment.getRefundedAmount()));
        }
        sb.append("============================================================");
        return sb.toString();
    }

    public String getId() {
        return id;
    }

    public String getRoomId() {
        return roomId;
    }

    public String getRoomNumber() {
        return roomNumber;
    }

    public String getRoomName() {
        return roomName;
    }

    public RoomCategory getRoomCategory() {
        return roomCategory;
    }

    public String getGuestName() {
        return guestName;
    }

    public String getGuestEmail() {
        return guestEmail;
    }

    public String getGuestPhone() {
        return guestPhone;
    }

    public int getGuestsCount() {
        return guestsCount;
    }

    public LocalDate getCheckInDate() {
        return checkInDate;
    }

    public LocalDate getCheckOutDate() {
        return checkOutDate;
    }

    public Room.PriceBreakdown getPricing() {
        return pricing;
    }

    public String getSpecialRequests() {
        return specialRequests;
    }

    public Status getStatus() {
        return status;
    }

    public Payment getPayment() {
        return payment;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getCancelledAt() {
        return cancelledAt;
    }

    public String getCancellationReason() {
        return cancellationReason;
    }
}
