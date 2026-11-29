package com.aurelia.hotel.storage;

import com.aurelia.hotel.model.Reservation;
import com.aurelia.hotel.model.Room;

import java.util.List;

public interface HotelRepository {
    record HotelData(List<Room> rooms, List<Reservation> reservations) {}

    HotelData load();

    void save(List<Room> rooms, List<Reservation> reservations);

    void exportReceipt(Reservation reservation, Room room);
}
