package com.aurelia.hotel.model;

public enum RoomCategory {
    STANDARD("Standard"),
    DELUXE("Deluxe"),
    SUITE("Suite");

    private final String label;

    RoomCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static RoomCategory fromString(String value) {
        for (RoomCategory category : values()) {
            if (category.name().equalsIgnoreCase(value.trim())
                    || category.label.equalsIgnoreCase(value.trim())) {
                return category;
            }
        }
        throw new IllegalArgumentException("Unknown room category: " + value);
    }
}
