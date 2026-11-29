package com.aurelia.hotel.model;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Abstract base class representing a hotel room.
 * Concrete subclasses specialize tax rates, fees, perks, and cancellation policies.
 */
public abstract class Room {
    public enum OperationalStatus {
        OPERATIONAL,
        MAINTENANCE
    }

    public record PriceBreakdown(
            int nights,
            double nightlyRate,
            double subtotal,
            double taxRate,
            double taxAmount,
            double serviceFee,
            double totalAmount
    ) {}

    private final String id;
    private final String roomNumber;
    private final String name;
    private final int floor;
    private final RoomCategory category;
    private double baseRate;
    private final int capacity;
    private final String bedType;
    private final int areaSqFt;
    private final List<String> amenities;
    private final String description;
    private OperationalStatus operationalStatus;

    protected Room(
            String id,
            String roomNumber,
            String name,
            int floor,
            RoomCategory category,
            double baseRate,
            int capacity,
            String bedType,
            int areaSqFt,
            List<String> amenities,
            String description,
            OperationalStatus operationalStatus
    ) {
        this.id = id;
        this.roomNumber = roomNumber;
        this.name = name;
        this.floor = floor;
        this.category = category;
        this.baseRate = baseRate;
        this.capacity = capacity;
        this.bedType = bedType;
        this.areaSqFt = areaSqFt;
        this.amenities = new ArrayList<>(amenities);
        this.description = description;
        this.operationalStatus = operationalStatus;
    }

    public abstract double getTaxRate();

    public abstract double getServiceFeePerNight();

    public abstract List<String> getCategoryPerks();

    public abstract String getCancellationPolicy();

    public abstract double getRefundRate(long hoursUntilCheckIn);

    public PriceBreakdown calculatePricing(int nights) {
        int safeNights = Math.max(1, nights);
        double subtotal = roundCurrency(baseRate * safeNights);
        double taxRate = getTaxRate();
        double taxAmount = roundCurrency(subtotal * taxRate);
        double serviceFee = roundCurrency(getServiceFeePerNight() * safeNights);
        double total = roundCurrency(subtotal + taxAmount + serviceFee);
        return new PriceBreakdown(safeNights, baseRate, subtotal, taxRate, taxAmount, serviceFee, total);
    }

    public boolean isOperational() {
        return operationalStatus == OperationalStatus.OPERATIONAL;
    }

    public String getId() {
        return id;
    }

    public String getRoomNumber() {
        return roomNumber;
    }

    public String getName() {
        return name;
    }

    public int getFloor() {
        return floor;
    }

    public RoomCategory getCategory() {
        return category;
    }

    public double getBaseRate() {
        return baseRate;
    }

    public void setBaseRate(double baseRate) {
        if (baseRate <= 0) {
            throw new IllegalArgumentException("Nightly rate must be positive.");
        }
        this.baseRate = roundCurrency(baseRate);
    }

    public int getCapacity() {
        return capacity;
    }

    public String getBedType() {
        return bedType;
    }

    public int getAreaSqFt() {
        return areaSqFt;
    }

    public List<String> getAmenities() {
        return Collections.unmodifiableList(amenities);
    }

    public String getDescription() {
        return description;
    }

    public OperationalStatus getOperationalStatus() {
        return operationalStatus;
    }

    public void setOperationalStatus(OperationalStatus operationalStatus) {
        this.operationalStatus = operationalStatus;
    }

    public static Room create(
            String id,
            String roomNumber,
            String name,
            int floor,
            RoomCategory category,
            double baseRate,
            int capacity,
            String bedType,
            int areaSqFt,
            List<String> amenities,
            String description,
            OperationalStatus status
    ) {
        return switch (category) {
            case STANDARD -> new StandardRoom(
                    id, roomNumber, name, floor, baseRate, capacity, bedType, areaSqFt, amenities, description, status);
            case DELUXE -> new DeluxeRoom(
                    id, roomNumber, name, floor, baseRate, capacity, bedType, areaSqFt, amenities, description, status);
            case SUITE -> new SuiteRoom(
                    id, roomNumber, name, floor, baseRate, capacity, bedType, areaSqFt, amenities, description, status);
        };
    }

    public static double roundCurrency(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
