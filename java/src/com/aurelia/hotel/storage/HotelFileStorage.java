package com.aurelia.hotel.storage;

import com.aurelia.hotel.model.Payment;
import com.aurelia.hotel.model.Reservation;
import com.aurelia.hotel.model.Room;
import com.aurelia.hotel.model.RoomCategory;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * File I/O persistence repository storing rooms, reservations, availability reports, and receipts on disk.
 */
public class HotelFileStorage implements HotelRepository {
    private final Path dataDir;
    private final Path roomsFile;
    private final Path reservationsFile;
    private final Path availabilityReportFile;

    public HotelFileStorage(Path dataDir) {
        this.dataDir = dataDir;
        this.roomsFile = dataDir.resolve("rooms.csv");
        this.reservationsFile = dataDir.resolve("reservations.csv");
        this.availabilityReportFile = dataDir.resolve("availability_report.txt");
    }

    @Override
    public HotelData load() {
        try {
            Files.createDirectories(dataDir);
            if (!Files.exists(roomsFile)) {
                HotelData seed = createSeedData();
                save(seed.rooms(), seed.reservations());
                return seed;
            }
            List<Room> rooms = readRooms();
            List<Reservation> reservations = Files.exists(reservationsFile)
                    ? readReservations()
                    : new ArrayList<>();
            return new HotelData(rooms, reservations);
        } catch (IOException e) {
            throw new RuntimeException("Failed to load hotel data from " + dataDir, e);
        }
    }

    @Override
    public void save(List<Room> rooms, List<Reservation> reservations) {
        try {
            Files.createDirectories(dataDir);
            writeRooms(rooms);
            writeReservations(reservations);
            writeAvailabilityReport(rooms, reservations);
        } catch (IOException e) {
            throw new RuntimeException("Failed to save hotel data to " + dataDir, e);
        }
    }

    @Override
    public void exportReceipt(Reservation reservation, Room room) {
        try {
            Files.createDirectories(dataDir);
            Path receiptFile = dataDir.resolve("receipt_" + reservation.getId() + ".txt");
            Files.writeString(receiptFile, reservation.formatDetails(room) + System.lineSeparator(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new RuntimeException("Failed to write booking receipt file.", e);
        }
    }

    public Path getDataDir() {
        return dataDir;
    }

    private void writeRooms(List<Room> rooms) throws IOException {
        List<String> lines = new ArrayList<>();
        lines.add("id,roomNumber,name,floor,category,baseRate,capacity,bedType,areaSqFt,amenities,description,operationalStatus");
        for (Room r : rooms) {
            lines.add(toCsvLine(
                    r.getId(),
                    r.getRoomNumber(),
                    r.getName(),
                    String.valueOf(r.getFloor()),
                    r.getCategory().name(),
                    String.valueOf(r.getBaseRate()),
                    String.valueOf(r.getCapacity()),
                    r.getBedType(),
                    String.valueOf(r.getAreaSqFt()),
                    String.join("|", r.getAmenities()),
                    r.getDescription(),
                    r.getOperationalStatus().name()
            ));
        }
        Files.write(roomsFile, lines, StandardCharsets.UTF_8);
    }

    private List<Room> readRooms() throws IOException {
        List<String> lines = Files.readAllLines(roomsFile, StandardCharsets.UTF_8);
        List<Room> rooms = new ArrayList<>();
        for (int i = 1; i < lines.size(); i++) {
            String line = lines.get(i).trim();
            if (line.isEmpty()) continue;
            List<String> cols = parseCsvLine(line);
            List<String> amenities = cols.get(9).isBlank()
                    ? List.of()
                    : Arrays.stream(cols.get(9).split("\\|")).map(String::trim).toList();
            rooms.add(Room.create(
                    cols.get(0),
                    cols.get(1),
                    cols.get(2),
                    Integer.parseInt(cols.get(3)),
                    RoomCategory.fromString(cols.get(4)),
                    Double.parseDouble(cols.get(5)),
                    Integer.parseInt(cols.get(6)),
                    cols.get(7),
                    Integer.parseInt(cols.get(8)),
                    amenities,
                    cols.get(10),
                    Room.OperationalStatus.valueOf(cols.get(11))
            ));
        }
        return rooms;
    }

    private void writeReservations(List<Reservation> reservations) throws IOException {
        List<String> lines = new ArrayList<>();
        lines.add(String.join(",",
                "id", "roomId", "roomNumber", "roomName", "roomCategory",
                "guestName", "guestEmail", "guestPhone", "guestsCount",
                "checkInDate", "checkOutDate",
                "nights", "nightlyRate", "subtotal", "taxRate", "taxAmount", "serviceFee", "totalAmount",
                "specialRequests", "status",
                "transactionId", "authCode", "paymentMethod", "maskedAccount",
                "amountPaid", "refundedAmount", "paymentStatus", "paidAt", "refundedAt",
                "createdAt", "cancelledAt", "cancellationReason"
        ));
        for (Reservation res : reservations) {
            Room.PriceBreakdown p = res.getPricing();
            Payment pay = res.getPayment();
            lines.add(toCsvLine(
                    res.getId(),
                    res.getRoomId(),
                    res.getRoomNumber(),
                    res.getRoomName(),
                    res.getRoomCategory().name(),
                    res.getGuestName(),
                    res.getGuestEmail(),
                    res.getGuestPhone(),
                    String.valueOf(res.getGuestsCount()),
                    res.getCheckInDate().toString(),
                    res.getCheckOutDate().toString(),
                    String.valueOf(p.nights()),
                    String.valueOf(p.nightlyRate()),
                    String.valueOf(p.subtotal()),
                    String.valueOf(p.taxRate()),
                    String.valueOf(p.taxAmount()),
                    String.valueOf(p.serviceFee()),
                    String.valueOf(p.totalAmount()),
                    res.getSpecialRequests(),
                    res.getStatus().name(),
                    pay.getTransactionId(),
                    pay.getAuthCode(),
                    pay.getMethod().name(),
                    pay.getMaskedAccount(),
                    String.valueOf(pay.getAmountPaid()),
                    String.valueOf(pay.getRefundedAmount()),
                    pay.getStatus().name(),
                    pay.getPaidAt().toString(),
                    pay.getRefundedAt() == null ? "" : pay.getRefundedAt().toString(),
                    res.getCreatedAt().toString(),
                    res.getCancelledAt() == null ? "" : res.getCancelledAt().toString(),
                    res.getCancellationReason()
            ));
        }
        Files.write(reservationsFile, lines, StandardCharsets.UTF_8);
    }

    private List<Reservation> readReservations() throws IOException {
        List<String> lines = Files.readAllLines(reservationsFile, StandardCharsets.UTF_8);
        List<Reservation> list = new ArrayList<>();
        for (int i = 1; i < lines.size(); i++) {
            String line = lines.get(i).trim();
            if (line.isEmpty()) continue;
            List<String> c = parseCsvLine(line);
            Room.PriceBreakdown pricing = new Room.PriceBreakdown(
                    Integer.parseInt(c.get(11)),
                    Double.parseDouble(c.get(12)),
                    Double.parseDouble(c.get(13)),
                    Double.parseDouble(c.get(14)),
                    Double.parseDouble(c.get(15)),
                    Double.parseDouble(c.get(16)),
                    Double.parseDouble(c.get(17))
            );
            Payment payment = new Payment(
                    c.get(20),
                    c.get(21),
                    Payment.Method.fromString(c.get(22)),
                    c.get(23),
                    Double.parseDouble(c.get(24)),
                    Double.parseDouble(c.get(25)),
                    Payment.Status.fromString(c.get(26)),
                    Instant.parse(c.get(27)),
                    c.get(28).isBlank() ? null : Instant.parse(c.get(28))
            );
            list.add(new Reservation(
                    c.get(0),
                    c.get(1),
                    c.get(2),
                    c.get(3),
                    RoomCategory.fromString(c.get(4)),
                    c.get(5),
                    c.get(6),
                    c.get(7),
                    Integer.parseInt(c.get(8)),
                    LocalDate.parse(c.get(9)),
                    LocalDate.parse(c.get(10)),
                    pricing,
                    c.get(18),
                    Reservation.Status.fromString(c.get(19)),
                    payment,
                    Instant.parse(c.get(29)),
                    c.get(30).isBlank() ? null : Instant.parse(c.get(30)),
                    c.get(31)
            ));
        }
        return list;
    }

    private void writeAvailabilityReport(List<Room> rooms, List<Reservation> reservations) throws IOException {
        StringBuilder sb = new StringBuilder();
        sb.append("AURELIA GRAND HOTEL - ROOM AVAILABILITY SNAPSHOT\n");
        sb.append("Updated: ").append(Instant.now()).append("\n");
        sb.append("============================================================\n");
        for (Room room : rooms) {
            sb.append(String.format("Room #%s | %-26s | %-8s | $%.2f/night | %s%n",
                    room.getRoomNumber(), room.getName(), room.getCategory().getLabel(),
                    room.getBaseRate(), room.getOperationalStatus().name()));
            List<Reservation> active = reservations.stream()
                    .filter(r -> r.getRoomId().equals(room.getId()) && r.isActive())
                    .toList();
            if (active.isEmpty()) {
                sb.append("   -> Open (no active bookings)\n");
            } else {
                for (Reservation r : active) {
                    sb.append(String.format("   -> %s (%s): %s to %s [%s]%n",
                            r.getId(), r.getGuestName(), r.getCheckInDate(), r.getCheckOutDate(), r.getStatus().getLabel()));
                }
            }
        }
        Files.writeString(availabilityReportFile, sb.toString(), StandardCharsets.UTF_8);
    }

    private HotelData createSeedData() {
        List<Room> rooms = List.of(
                Room.create("rm-101", "101", "Courtyard Classic Queen", 1, RoomCategory.STANDARD,
                        125, 2, "1 Queen Bed", 310,
                        List.of("High-Speed Wi-Fi", "Smart TV", "Work Desk", "Rain Shower"),
                        "Quiet garden-facing room for business and weekend stays.",
                        Room.OperationalStatus.OPERATIONAL),
                Room.create("rm-104", "104", "Heritage Twin Standard", 1, RoomCategory.STANDARD,
                        138, 2, "2 Twin Beds", 330,
                        List.of("High-Speed Wi-Fi", "Smart TV", "Tea & Coffee Kettle", "In-Room Safe"),
                        "Bright dual-bed room with acoustic glazing.",
                        Room.OperationalStatus.OPERATIONAL),
                Room.create("rm-202", "202", "Skyline Veranda Deluxe", 2, RoomCategory.DELUXE,
                        215, 3, "1 King Bed", 450,
                        List.of("Private Balcony", "Breakfast Included", "Nespresso Bar", "Soaking Tub"),
                        "Corner deluxe room overlooking the city skyline.",
                        Room.OperationalStatus.OPERATIONAL),
                Room.create("rm-208", "208", "Botanical Terrace Deluxe", 2, RoomCategory.DELUXE,
                        235, 4, "2 Queen Beds", 495,
                        List.of("Garden Terrace", "Breakfast Included", "Mini Bar"),
                        "Family-friendly deluxe room opening onto a landscaped terrace.",
                        Room.OperationalStatus.OPERATIONAL),
                Room.create("rm-301", "301", "Aurelia Executive Suite", 3, RoomCategory.SUITE,
                        390, 4, "1 King Bed + Sofa Bed", 760,
                        List.of("Separate Living Room", "Lounge Access", "Airport Transfer", "Jacuzzi Tub"),
                        "Signature suite with dining salon and dedicated concierge.",
                        Room.OperationalStatus.OPERATIONAL),
                Room.create("rm-401", "401", "Presidential Rooftop Suite", 4, RoomCategory.SUITE,
                        560, 6, "2 King Beds", 1120,
                        List.of("Panoramic Terrace", "Private Butler", "Spa Access", "Private Dining"),
                        "Top-floor flagship residence with 270-degree views.",
                        Room.OperationalStatus.OPERATIONAL)
        );

        Room rm202 = rooms.get(2);
        LocalDate in1 = LocalDate.now().plusDays(1);
        LocalDate out1 = LocalDate.now().plusDays(4);
        Payment p1 = new Payment("TXN-SEED-9401", "AUTH-829104", Payment.Method.CARD,
                "**** **** **** 4242", rm202.calculatePricing(3).totalAmount(), 0.0,
                Payment.Status.PAID, Instant.now().minusSeconds(3600), null);

        Reservation r1 = new Reservation(
                "RES-2041", rm202.getId(), rm202.getRoomNumber(), rm202.getName(), rm202.getCategory(),
                "Elena Vance", "elena.vance@example.com", "+1 555-0148", 2,
                in1, out1, rm202.calculatePricing(3), "High floor preferred",
                Reservation.Status.CONFIRMED, p1, Instant.now().minusSeconds(3600), null, ""
        );

        return new HotelData(new ArrayList<>(rooms), new ArrayList<>(List.of(r1)));
    }

    private static String toCsvLine(String... fields) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < fields.length; i++) {
            if (i > 0) sb.append(',');
            String value = fields[i] == null ? "" : fields[i];
            sb.append('"').append(value.replace("\"", "\"\"")).append('"');
        }
        return sb.toString();
    }

    private static List<String> parseCsvLine(String line) {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (inQuotes) {
                if (ch == '"') {
                    if (i + 1 < line.length() && line.charAt(i + 1) == '"') {
                        current.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    current.append(ch);
                }
            } else if (ch == '"') {
                inQuotes = true;
            } else if (ch == ',') {
                fields.add(current.toString());
                current.setLength(0);
            } else {
                current.append(ch);
            }
        }
        fields.add(current.toString());
        return fields;
    }
}
