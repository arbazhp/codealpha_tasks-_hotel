package com.aurelia.hotel.model;

import java.util.List;

public class DeluxeRoom extends Room {
    public DeluxeRoom(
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
        super(id, roomNumber, name, floor, RoomCategory.DELUXE, baseRate, capacity, bedType, areaSqFt, amenities, description, operationalStatus);
    }

    @Override
    public double getTaxRate() {
        return 0.14;
    }

    @Override
    public double getServiceFeePerNight() {
        return 18.0;
    }

    @Override
    public List<String> getCategoryPerks() {
        return List.of("Artisan Breakfast Included", "Skyline Balcony", "Late Checkout (1 PM)", "Nespresso Bar");
    }

    @Override
    public String getCancellationPolicy() {
        return "100% refund up to 48h before check-in; 75% refund inside 48h.";
    }

    @Override
    public double getRefundRate(long hoursUntilCheckIn) {
        return hoursUntilCheckIn >= 48 ? 1.0 : 0.75;
    }
}
