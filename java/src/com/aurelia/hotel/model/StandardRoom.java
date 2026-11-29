package com.aurelia.hotel.model;

import java.util.List;

public class StandardRoom extends Room {
    public StandardRoom(
            String id,
            String roomNumber,
            String name,
            int floor,
            double baseRate,
            int capacity,
            String bedType,
            int areaSqFt,
            List<String> amenities,
            String description,
            OperationalStatus operationalStatus
    ) {
        super(id, roomNumber, name, floor, RoomCategory.STANDARD, baseRate, capacity, bedType, areaSqFt, amenities, description, operationalStatus);
    }

    @Override
    public double getTaxRate() {
        return 0.12;
    }

    @Override
    public double getServiceFeePerNight() {
        return 12.0;
    }

    @Override
    public List<String> getCategoryPerks() {
        return List.of("Complimentary Wi-Fi", "Daily Housekeeping", "24/7 Front Desk");
    }

    @Override
    public String getCancellationPolicy() {
        return "100% refund up to 24h before check-in; 50% refund inside 24h.";
    }

    @Override
    public double getRefundRate(long hoursUntilCheckIn) {
        return hoursUntilCheckIn >= 24 ? 1.0 : 0.5;
    }
}
