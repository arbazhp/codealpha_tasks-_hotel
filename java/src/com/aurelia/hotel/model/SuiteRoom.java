package com.aurelia.hotel.model;

import java.util.List;

public class SuiteRoom extends Room {
    public SuiteRoom(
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
        super(id, roomNumber, name, floor, RoomCategory.SUITE, baseRate, capacity, bedType, areaSqFt, amenities, description, operationalStatus);
    }

    @Override
    public double getTaxRate() {
        return 0.18;
    }

    @Override
    public double getServiceFeePerNight() {
        return 25.0;
    }

    @Override
    public List<String> getCategoryPerks() {
        return List.of("Private Lounge & Concierge", "Airport Chauffeur Transfer", "Spa Thermal Access", "Breakfast & Canapes");
    }

    @Override
    public String getCancellationPolicy() {
        return "100% flexible refund up to 12h before check-in; 80% refund thereafter.";
    }

    @Override
    public double getRefundRate(long hoursUntilCheckIn) {
        return hoursUntilCheckIn >= 12 ? 1.0 : 0.8;
    }
}
