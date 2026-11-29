package com.aurelia.hotel.web;

import com.aurelia.hotel.model.Payment;
import com.aurelia.hotel.model.Reservation;
import com.aurelia.hotel.model.Room;
import com.aurelia.hotel.model.RoomCategory;
import com.aurelia.hotel.service.HotelReservationSystem;
import com.aurelia.hotel.service.PaymentProcessor;
import com.aurelia.hotel.storage.HotelFileStorage;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Embedded Java HTTP Web Portal Server for Aurelia Grand Hotel Reservation System.
 * Exposes a full single-page web UI backed by HotelReservationSystem and File I/O persistence.
 */
public class WebPortalServer {
    private final HotelReservationSystem system;
    private final HotelFileStorage storage;
    private final int port;

    public WebPortalServer(HotelReservationSystem system, HotelFileStorage storage, int port) {
        this.system = system;
        this.storage = storage;
        this.port = port;
    }

    public void start() throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/", this::handleRoot);
        server.createContext("/api/state", this::handleState);
        server.createContext("/api/bookings", this::handleBook);
        server.createContext("/api/reservations/cancel", this::handleCancel);
        server.createContext("/api/reservations/checkin", this::handleCheckIn);
        server.createContext("/api/rooms", this::handleAddRoom);
        server.createContext("/api/rooms/update", this::handleUpdateRoom);
        server.createContext("/api/export/csv", this::handleExportCsv);
        server.setExecutor(Executors.newFixedThreadPool(8));
        server.start();
        System.out.println("Aurelia Grand Java Web Portal running at http://127.0.0.1:" + port);
    }

    private void handleRoot(HttpExchange ex) throws IOException {
        if (!"GET".equalsIgnoreCase(ex.getRequestMethod())) {
            sendText(ex, 405, "text/plain", "Method not allowed");
            return;
        }
        sendText(ex, 200, "text/html; charset=utf-8", PORTAL_HTML);
    }

    private void handleState(HttpExchange ex) throws IOException {
        if (!"GET".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJsonError(ex, 405, "Method not allowed");
            return;
        }
        Map<String, String> query = parseQuery(ex.getRequestURI().getRawQuery());
        LocalDate checkIn = parseDateOrDefault(query.get("checkIn"), LocalDate.now().plusDays(1));
        LocalDate checkOut = parseDateOrDefault(query.get("checkOut"), checkIn.plusDays(2));

        List<Room> rooms = system.getAllRooms();
        List<Reservation> reservations = system.getAllReservations();

        StringBuilder json = new StringBuilder();
        json.append("{");
        json.append("\"storageDir\":").append(q(storage.getDataDir().toAbsolutePath().toString())).append(",");
        json.append("\"checkIn\":").append(q(checkIn.toString())).append(",");
        json.append("\"checkOut\":").append(q(checkOut.toString())).append(",");
        json.append("\"rooms\":[");
        for (int i = 0; i < rooms.size(); i++) {
            if (i > 0) json.append(",");
            Room r = rooms.get(i);
            boolean avail = system.isRoomAvailable(r.getId(), checkIn, checkOut);
            json.append("{");
            json.append("\"id\":").append(q(r.getId())).append(",");
            json.append("\"roomNumber\":").append(q(r.getRoomNumber())).append(",");
            json.append("\"name\":").append(q(r.getName())).append(",");
            json.append("\"floor\":").append(r.getFloor()).append(",");
            json.append("\"category\":").append(q(r.getCategory().getLabel())).append(",");
            json.append("\"baseRate\":").append(r.getBaseRate()).append(",");
            json.append("\"taxRate\":").append(r.getTaxRate()).append(",");
            json.append("\"serviceFeePerNight\":").append(r.getServiceFeePerNight()).append(",");
            json.append("\"capacity\":").append(r.getCapacity()).append(",");
            json.append("\"bedType\":").append(q(r.getBedType())).append(",");
            json.append("\"areaSqFt\":").append(r.getAreaSqFt()).append(",");
            json.append("\"description\":").append(q(r.getDescription())).append(",");
            json.append("\"operationalStatus\":").append(q(r.getOperationalStatus().name())).append(",");
            json.append("\"available\":").append(avail).append(",");
            json.append("\"cancellationPolicy\":").append(q(r.getCancellationPolicy())).append(",");
            json.append("\"perks\":").append(stringListJson(r.getCategoryPerks())).append(",");
            json.append("\"amenities\":").append(stringListJson(r.getAmenities()));
            json.append("}");
        }
        json.append("],\"reservations\":[");
        for (int i = 0; i < reservations.size(); i++) {
            if (i > 0) json.append(",");
            json.append(reservationToJson(reservations.get(i)));
        }
        json.append("]}");
        sendText(ex, 200, "application/json; charset=utf-8", json.toString());
    }

    private void handleBook(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJsonError(ex, 405, "Method not allowed");
            return;
        }
        try {
            Map<String, String> body = parseFormBody(ex);
            String roomNumber = req(body, "roomNumber");
            String guestName = req(body, "guestName");
            String guestEmail = req(body, "guestEmail");
            String guestPhone = body.getOrDefault("guestPhone", "");
            int guestsCount = Integer.parseInt(body.getOrDefault("guestsCount", "1"));
            LocalDate checkIn = LocalDate.parse(req(body, "checkInDate"));
            LocalDate checkOut = LocalDate.parse(req(body, "checkOutDate"));
            String specialRequests = body.getOrDefault("specialRequests", "");

            Payment.Method method = Payment.Method.fromString(body.getOrDefault("paymentMethod", "Card"));
            PaymentProcessor.PaymentRequest paymentReq = new PaymentProcessor.PaymentRequest(
                    method,
                    1.0,
                    body.getOrDefault("cardHolder", guestName),
                    body.getOrDefault("cardNumber", ""),
                    body.getOrDefault("expiry", ""),
                    body.getOrDefault("cvv", ""),
                    body.getOrDefault("upiId", ""),
                    body.getOrDefault("bankName", "")
            );

            Reservation created = system.bookRoom(
                    roomNumber, guestName, guestEmail, guestPhone, guestsCount,
                    checkIn, checkOut, specialRequests, paymentReq
            );
            sendText(ex, 201, "application/json; charset=utf-8", reservationToJson(created));
        } catch (Exception err) {
            sendJsonError(ex, 400, err.getMessage());
        }
    }

    private void handleCancel(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJsonError(ex, 405, "Method not allowed");
            return;
        }
        try {
            Map<String, String> body = parseFormBody(ex);
            String id = req(body, "id");
            String reason = body.getOrDefault("reason", "Cancelled by guest");
            Reservation cancelled = system.cancelReservation(id, reason);
            sendText(ex, 200, "application/json; charset=utf-8", reservationToJson(cancelled));
        } catch (Exception err) {
            sendJsonError(ex, 400, err.getMessage());
        }
    }

    private void handleCheckIn(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJsonError(ex, 405, "Method not allowed");
            return;
        }
        try {
            Map<String, String> body = parseFormBody(ex);
            String id = req(body, "id");
            Reservation checkedIn = system.checkInReservation(id);
            sendText(ex, 200, "application/json; charset=utf-8", reservationToJson(checkedIn));
        } catch (Exception err) {
            sendJsonError(ex, 400, err.getMessage());
        }
    }

    private void handleAddRoom(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJsonError(ex, 405, "Method not allowed");
            return;
        }
        try {
            Map<String, String> body = parseFormBody(ex);
            String roomNumber = req(body, "roomNumber");
            String name = req(body, "name");
            int floor = Integer.parseInt(body.getOrDefault("floor", "2"));
            RoomCategory cat = RoomCategory.fromString(req(body, "category"));
            double rate = Double.parseDouble(req(body, "baseRate"));
            int capacity = Integer.parseInt(body.getOrDefault("capacity", "2"));
            String bedType = body.getOrDefault("bedType", "1 Queen Bed");
            int area = Integer.parseInt(body.getOrDefault("areaSqFt", "350"));
            String amenitiesRaw = body.getOrDefault("amenities", "High-Speed Wi-Fi, Smart TV");
            List<String> amenities = List.of(amenitiesRaw.split(",")).stream()
                    .map(String::trim).filter(s -> !s.isEmpty()).toList();
            String desc = body.getOrDefault("description", "Newly added hotel room.");
            Room added = system.addRoom(roomNumber, name, floor, cat, rate, capacity, bedType, area, amenities, desc);
            sendText(ex, 201, "application/json; charset=utf-8", "{\"roomNumber\":" + q(added.getRoomNumber()) + "}");
        } catch (Exception err) {
            sendJsonError(ex, 400, err.getMessage());
        }
    }

    private void handleUpdateRoom(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJsonError(ex, 405, "Method not allowed");
            return;
        }
        try {
            Map<String, String> body = parseFormBody(ex);
            String roomNumber = req(body, "roomNumber");
            if (body.containsKey("baseRate") && !body.get("baseRate").isBlank()) {
                system.updateRoomRate(roomNumber, Double.parseDouble(body.get("baseRate")));
            }
            if (body.containsKey("operationalStatus") && !body.get("operationalStatus").isBlank()) {
                system.setRoomOperationalStatus(roomNumber, Room.OperationalStatus.valueOf(body.get("operationalStatus")));
            }
            sendText(ex, 200, "application/json; charset=utf-8", "{\"updated\":true}");
        } catch (Exception err) {
            sendJsonError(ex, 400, err.getMessage());
        }
    }

    private void handleExportCsv(HttpExchange ex) throws IOException {
        Path csvPath = storage.getDataDir().resolve("reservations.csv");
        String content = Files.exists(csvPath) ? Files.readString(csvPath, StandardCharsets.UTF_8) : "";
        ex.getResponseHeaders().set("Content-Disposition", "attachment; filename=\"reservations.csv\"");
        sendText(ex, 200, "text/csv; charset=utf-8", content);
    }

    private String reservationToJson(Reservation r) {
        Room.PriceBreakdown p = r.getPricing();
        Payment pay = r.getPayment();
        double refundPreview = r.isActive() ? system.previewRefundAmount(r.getId()) : pay.getRefundedAmount();
        Room room = system.findRoomById(r.getRoomId()).orElse(null);
        List<String> perks = room == null ? List.of() : room.getCategoryPerks();

        return "{"
                + "\"id\":" + q(r.getId()) + ","
                + "\"roomId\":" + q(r.getRoomId()) + ","
                + "\"roomNumber\":" + q(r.getRoomNumber()) + ","
                + "\"roomName\":" + q(r.getRoomName()) + ","
                + "\"roomCategory\":" + q(r.getRoomCategory().getLabel()) + ","
                + "\"guestName\":" + q(r.getGuestName()) + ","
                + "\"guestEmail\":" + q(r.getGuestEmail()) + ","
                + "\"guestPhone\":" + q(r.getGuestPhone()) + ","
                + "\"guestsCount\":" + r.getGuestsCount() + ","
                + "\"checkInDate\":" + q(r.getCheckInDate().toString()) + ","
                + "\"checkOutDate\":" + q(r.getCheckOutDate().toString()) + ","
                + "\"specialRequests\":" + q(r.getSpecialRequests()) + ","
                + "\"status\":" + q(r.getStatus().getLabel()) + ","
                + "\"createdAt\":" + q(r.getCreatedAt().toString()) + ","
                + "\"cancelledAt\":" + (r.getCancelledAt() == null ? "null" : q(r.getCancelledAt().toString())) + ","
                + "\"cancellationReason\":" + q(r.getCancellationReason()) + ","
                + "\"refundPreview\":" + refundPreview + ","
                + "\"perks\":" + stringListJson(perks) + ","
                + "\"pricing\":{"
                + "\"nights\":" + p.nights() + ","
                + "\"nightlyRate\":" + p.nightlyRate() + ","
                + "\"subtotal\":" + p.subtotal() + ","
                + "\"taxRate\":" + p.taxRate() + ","
                + "\"taxAmount\":" + p.taxAmount() + ","
                + "\"serviceFee\":" + p.serviceFee() + ","
                + "\"totalAmount\":" + p.totalAmount()
                + "},"
                + "\"payment\":{"
                + "\"transactionId\":" + q(pay.getTransactionId()) + ","
                + "\"authCode\":" + q(pay.getAuthCode()) + ","
                + "\"method\":" + q(pay.getMethod().getLabel()) + ","
                + "\"maskedAccount\":" + q(pay.getMaskedAccount()) + ","
                + "\"amountPaid\":" + pay.getAmountPaid() + ","
                + "\"refundedAmount\":" + pay.getRefundedAmount() + ","
                + "\"status\":" + q(pay.getStatus().getLabel()) + ","
                + "\"paidAt\":" + q(pay.getPaidAt().toString())
                + "}"
                + "}";
    }

    private static Map<String, String> parseFormBody(HttpExchange ex) throws IOException {
        String raw = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        return parseQuery(raw);
    }

    private static Map<String, String> parseQuery(String raw) {
        Map<String, String> map = new HashMap<>();
        if (raw == null || raw.isBlank()) return map;
        for (String pair : raw.split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String k = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                String v = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                map.put(k, v);
            }
        }
        return map;
    }

    private static LocalDate parseDateOrDefault(String val, LocalDate fallback) {
        try {
            return (val == null || val.isBlank()) ? fallback : LocalDate.parse(val);
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private static String req(Map<String, String> map, String key) {
        String v = map.get(key);
        if (v == null || v.isBlank()) {
            throw new IllegalArgumentException("Missing required field: " + key);
        }
        return v;
    }

    private static void sendJsonError(HttpExchange ex, int status, String message) throws IOException {
        sendText(ex, status, "application/json; charset=utf-8", "{\"error\":" + q(message == null ? "Request failed" : message) + "}");
    }

    private static void sendText(HttpExchange ex, int status, String contentType, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", contentType);
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static String stringListJson(List<String> items) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < items.size(); i++) {
            if (i > 0) sb.append(",");
            sb.append(q(items.get(i)));
        }
        sb.append("]");
        return sb.toString();
    }

    private static String q(String value) {
        if (value == null) return "\"\"";
        String escaped = value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
        return "\"" + escaped + "\"";
    }

    private static final String PORTAL_HTML = """
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Aurelia Grand — Java Web Portal</title>
  <style>
    :root {
      --bg:#f6f4ef; --surface:#fff; --muted:#f0ede5; --ink:#171b24; --sub:#5b6373;
      --border:#e3ded2; --brand:#1b365d; --brand-hover:#132846; --accent:#b8862d;
      --accent-soft:#f9f1e1; --ok:#166534; --ok-bg:#dcfce7; --warn:#92400e; --warn-bg:#fef3c7;
      --err:#991b1b; --err-bg:#fee2e2; --shadow:0 10px 28px rgba(23,27,36,.08);
    }
    * { box-sizing:border-box; }
    body { margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; background:var(--bg); color:var(--ink); }
    .topbar { background:rgba(255,255,255,.94); border-bottom:1px solid var(--border); position:sticky; top:0; z-index:40; }
    .topbar-inner { max-width:1240px; margin:0 auto; padding:14px 24px; display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap; }
    .brand h1 { margin:0; font-size:1.35rem; color:var(--brand); font-family:Georgia,serif; }
    .brand span { font-size:.76rem; color:var(--sub); }
    .tabs { display:flex; gap:6px; background:var(--muted); padding:5px; border-radius:12px; flex-wrap:wrap; }
    .tab { border:none; background:transparent; padding:8px 14px; border-radius:8px; cursor:pointer; font-weight:600; color:var(--sub); font-size:.86rem; }
    .tab.active { background:#fff; color:var(--brand); box-shadow:0 1px 3px rgba(0,0,0,.08); }
    .pill-status { font-size:.78rem; padding:6px 12px; border-radius:999px; background:#fff; border:1px solid var(--border); color:var(--ok); font-weight:600; }
    main { max-width:1240px; margin:0 auto; padding:26px 24px 60px; }
    .hero { background:linear-gradient(125deg,#162a49,#294c82); color:#fff; border-radius:18px; padding:28px; margin-bottom:22px; box-shadow:var(--shadow); }
    .hero h2 { margin:0 0 6px; font-size:1.95rem; font-family:Georgia,serif; }
    .hero p { margin:0 0 18px; opacity:.85; font-size:.93rem; }
    .search-grid { background:#fff; color:var(--ink); border-radius:14px; padding:14px; display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:12px; align-items:end; }
    @media (max-width:900px) { .search-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    .field { display:flex; flex-direction:column; gap:5px; }
    .field label { font-size:.72rem; font-weight:700; text-transform:uppercase; color:var(--sub); letter-spacing:.04em; }
    .input, .select { width:100%; border:1px solid #cfc8b8; border-radius:8px; padding:9px 10px; font-size:.88rem; background:#fff; }
    .filter-bar { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:18px; }
    .cat-pills { display:flex; gap:8px; flex-wrap:wrap; }
    .cat-pill { border:1px solid #cfc8b8; background:#fff; padding:7px 14px; border-radius:999px; cursor:pointer; font-weight:600; font-size:.84rem; color:var(--sub); }
    .cat-pill.active { background:var(--brand); border-color:var(--brand); color:#fff; }
    .rooms-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(335px,1fr)); gap:18px; }
    .card { background:#fff; border:1px solid var(--border); border-radius:14px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 1px 3px rgba(0,0,0,.05); }
    .visual { height:136px; padding:15px; color:#fff; display:flex; flex-direction:column; justify-content:space-between; }
    .visual.Standard { background:linear-gradient(135deg,#3b526b,#58728e); }
    .visual.Deluxe { background:linear-gradient(135deg,#1b365d,#375c93); }
    .visual.Suite { background:linear-gradient(135deg,#3e2b1d,#8e6528); }
    .chip { background:rgba(255,255,255,.22); border:1px solid rgba(255,255,255,.32); padding:3px 10px; border-radius:999px; font-size:.72rem; font-weight:700; text-transform:uppercase; }
    .badge { padding:3px 10px; border-radius:999px; font-size:.72rem; font-weight:700; display:inline-block; }
    .badge.ok { background:var(--ok-bg); color:var(--ok); }
    .badge.warn { background:var(--warn-bg); color:var(--warn); }
    .badge.err { background:var(--err-bg); color:var(--err); }
    .badge.info { background:#dbeafe; color:#1e40af; }
    .card-body { padding:16px; display:flex; flex-direction:column; gap:10px; flex:1; }
    .row-between { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
    .card-title { margin:0; font-size:1.22rem; font-family:Georgia,serif; }
    .price strong { font-size:1.15rem; color:var(--brand); }
    .tags { display:flex; flex-wrap:wrap; gap:6px; }
    .tag { background:var(--muted); font-size:.74rem; padding:4px 8px; border-radius:6px; }
    .tag.perk { background:var(--accent-soft); color:#845b15; font-weight:600; }
    .card-foot { margin-top:auto; padding-top:12px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; }
    .btn { border:1px solid transparent; border-radius:8px; padding:9px 14px; font-size:.84rem; font-weight:600; cursor:pointer; }
    .btn-primary { background:var(--brand); color:#fff; }
    .btn-primary:hover:not(:disabled) { background:var(--brand-hover); }
    .btn-accent { background:var(--accent); color:#fff; }
    .btn-secondary { background:#fff; border-color:#cfc8b8; color:var(--ink); }
    .btn-danger { background:var(--err-bg); color:var(--err); border-color:#fecaca; }
    .btn:disabled { opacity:.5; cursor:not-allowed; }
    .kpi-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:14px; margin-bottom:20px; }
    .kpi { background:#fff; border:1px solid var(--border); border-radius:14px; padding:16px; }
    .kpi .val { font-size:1.65rem; font-weight:700; color:var(--brand); margin:4px 0; }
    .table-wrap { background:#fff; border:1px solid var(--border); border-radius:14px; overflow-x:auto; }
    table { width:100%; border-collapse:collapse; font-size:.86rem; }
    th { text-align:left; padding:12px 14px; background:var(--muted); color:var(--sub); font-size:.74rem; text-transform:uppercase; }
    td { padding:12px 14px; border-top:1px solid var(--border); }
    .modal-bg { position:fixed; inset:0; background:rgba(15,23,42,.56); display:none; align-items:center; justify-content:center; padding:16px; z-index:100; }
    .modal-bg.open { display:flex; }
    .modal { background:#fff; width:100%; max-width:650px; max-height:90vh; overflow-y:auto; border-radius:18px; box-shadow:0 22px 48px rgba(0,0,0,.22); }
    .modal-head { padding:18px 22px; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; }
    .modal-body { padding:20px 22px; display:flex; flex-direction:column; gap:14px; }
    .modal-foot { padding:14px 22px; background:var(--muted); border-top:1px solid var(--border); display:flex; justify-content:flex-end; gap:10px; }
    .grid2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
    @media (max-width:600px) { .grid2 { grid-template-columns:1fr; } }
    .box { background:var(--muted); border:1px solid var(--border); border-radius:12px; padding:14px; display:flex; flex-direction:column; gap:6px; font-size:.86rem; }
    .sum-row { display:flex; justify-content:space-between; }
    .sum-row.total { border-top:1px dashed #bfb6a3; padding-top:8px; margin-top:4px; font-weight:700; font-size:1rem; color:var(--brand); }
    .pay-tabs { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
    .pay-opt { border:1.5px solid #cfc8b8; background:#fff; border-radius:8px; padding:10px; cursor:pointer; font-weight:600; font-size:.84rem; }
    .pay-opt.active { border-color:var(--brand); background:#eff4fb; color:var(--brand); }
    .alert-err { background:var(--err-bg); color:var(--err); padding:10px 12px; border-radius:8px; font-size:.84rem; display:none; }
    .toast { position:fixed; bottom:22px; right:22px; background:var(--ink); color:#fff; padding:12px 18px; border-radius:10px; display:none; z-index:200; font-size:.86rem; }
    pre { background:#121722; color:#e2e8f0; padding:14px; border-radius:10px; overflow:auto; max-height:360px; font-size:.78rem; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <h1>Aurelia Grand</h1>
        <span>Java OOP Web Portal · File I/O Persistence</span>
      </div>
      <nav class="tabs">
        <button class="tab active" onclick="switchTab('search', this)">Search &amp; Book</button>
        <button class="tab" onclick="switchTab('reservations', this)">Reservations (<span id="res-count">0</span>)</button>
        <button class="tab" onclick="switchTab('manage', this)">Manage Rooms</button>
        <button class="tab" onclick="switchTab('storage', this)">File I/O State</button>
      </nav>
      <div class="pill-status">Java Server + CSV/TXT File I/O</div>
    </div>
  </header>

  <main>
    <section id="tab-search">
      <div class="hero">
        <h2>Find &amp; Reserve Your Ideal Room</h2>
        <p>Live Java OOP availability checking across Standard, Deluxe &amp; Suite categories with simulated checkout.</p>
        <div class="search-grid">
          <div class="field"><label>Keyword</label><input id="q-keyword" class="input" placeholder="Suite, balcony, 202..." oninput="renderRooms()" /></div>
          <div class="field"><label>Check-In</label><input id="q-checkin" type="date" class="input" onchange="loadState()" /></div>
          <div class="field"><label>Check-Out</label><input id="q-checkout" type="date" class="input" onchange="loadState()" /></div>
          <div class="field"><label>Guests</label><select id="q-guests" class="select" onchange="renderRooms()">
            <option value="1">1 Guest</option><option value="2" selected>2 Guests</option>
            <option value="3">3 Guests</option><option value="4">4 Guests</option><option value="6">6 Guests</option>
          </select></div>
          <div class="field"><label>Max Rate: $<span id="rate-label">700</span></label><input id="q-rate" type="range" min="120" max="700" step="20" value="700" oninput="document.getElementById('rate-label').textContent=this.value; renderRooms()" /></div>
        </div>
      </div>

      <div class="filter-bar">
        <div class="cat-pills">
          <button class="cat-pill active" onclick="setCategory('All', this)">All Categories</button>
          <button class="cat-pill" onclick="setCategory('Standard', this)">Standard</button>
          <button class="cat-pill" onclick="setCategory('Deluxe', this)">Deluxe</button>
          <button class="cat-pill" onclick="setCategory('Suite', this)">Suite</button>
        </div>
        <label style="font-size:.86rem;font-weight:600;cursor:pointer;">
          <input type="checkbox" id="q-only-avail" onchange="renderRooms()" /> Only show available rooms
        </label>
      </div>
      <div id="rooms-grid" class="rooms-grid"></div>
    </section>

    <section id="tab-reservations" style="display:none;">
      <div class="row-between" style="margin-bottom:16px;align-items:center;">
        <div><h2 style="margin:0;font-family:Georgia,serif;color:var(--brand)">Reservations &amp; Receipts</h2></div>
        <input id="res-search" class="input" style="max-width:260px;" placeholder="Filter by ID, guest, room..." oninput="renderReservations()" />
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Booking ID</th><th>Guest</th><th>Room</th><th>Dates</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody id="res-tbody"></tbody>
        </table>
      </div>
    </section>

    <section id="tab-manage" style="display:none;">
      <div class="kpi-grid" id="kpi-grid"></div>
      <div class="card" style="padding:18px;margin-bottom:18px;">
        <h3 style="margin:0 0 12px;color:var(--brand);font-family:Georgia,serif;">Add New Room</h3>
        <form onsubmit="addRoom(event)" class="grid2">
          <div class="field"><label>Room Number *</label><input id="nr-num" class="input" required placeholder="305" /></div>
          <div class="field"><label>Title *</label><input id="nr-name" class="input" required placeholder="Parkview Corner Deluxe" /></div>
          <div class="field"><label>Category</label><select id="nr-cat" class="select"><option>Standard</option><option>Deluxe</option><option>Suite</option></select></div>
          <div class="field"><label>Nightly Rate ($)</label><input id="nr-rate" type="number" class="input" value="185" min="50" required /></div>
          <div class="field"><label>Capacity</label><input id="nr-cap" type="number" class="input" value="2" min="1" max="8" /></div>
          <div class="field"><label>Bed Type</label><input id="nr-bed" class="input" value="1 Queen Bed" /></div>
          <div class="field" style="grid-column:1/-1;"><label>Amenities (comma-separated)</label><input id="nr-am" class="input" value="High-Speed Wi-Fi, Smart TV, Espresso Bar" /></div>
          <div style="grid-column:1/-1;display:flex;justify-content:flex-end;"><button class="btn btn-primary" type="submit">Add Room to File Storage</button></div>
        </form>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Room</th><th>Category</th><th>Rate ($)</th><th>Window Status</th><th>Operations</th></tr></thead>
          <tbody id="manage-tbody"></tbody>
        </table>
      </div>
    </section>

    <section id="tab-storage" style="display:none;">
      <div class="row-between" style="margin-bottom:14px;align-items:center;">
        <div>
          <h2 style="margin:0;font-family:Georgia,serif;color:var(--brand);">Java File I/O Storage</h2>
          <span style="font-size:.84rem;color:var(--sub);">Directory: <code id="storage-dir"></code></span>
        </div>
        <a class="btn btn-primary" href="/api/export/csv">Download reservations.csv</a>
      </div>
      <pre id="raw-json"></pre>
    </section>
  </main>

  <!-- Booking & Payment Simulation Modal -->
  <div id="book-modal" class="modal-bg">
    <div class="modal">
      <div class="modal-head">
        <div><h3 id="bm-title" style="margin:0;color:var(--brand);font-family:Georgia,serif;">Reserve Room</h3><span id="bm-sub" style="font-size:.82rem;color:var(--sub);"></span></div>
        <button class="btn btn-secondary" onclick="closeModal('book-modal')">Close</button>
      </div>
      <form onsubmit="submitBooking(event)">
        <div class="modal-body">
          <div id="bm-err" class="alert-err"></div>
          <div class="grid2">
            <div class="field"><label>Guest Name *</label><input id="bk-name" class="input" required placeholder="Jordan Rivera" /></div>
            <div class="field"><label>Email *</label><input id="bk-email" type="email" class="input" required placeholder="jordan@example.com" /></div>
            <div class="field"><label>Phone</label><input id="bk-phone" class="input" placeholder="+1 555-0123" /></div>
            <div class="field"><label>Guests</label><input id="bk-guests" type="number" min="1" class="input" value="2" /></div>
          </div>
          <div class="field"><label>Special Requests</label><input id="bk-req" class="input" placeholder="Early check-in, high floor..." /></div>
          <div id="bm-quote" class="box"></div>
          <div>
            <label style="font-size:.74rem;font-weight:700;text-transform:uppercase;color:var(--sub);display:block;margin-bottom:6px;">Payment Simulation</label>
            <div class="pay-tabs">
              <button type="button" class="pay-opt active" onclick="setPayMethod('Card', this)">Card</button>
              <button type="button" class="pay-opt" onclick="setPayMethod('UPI', this)">UPI</button>
              <button type="button" class="pay-opt" onclick="setPayMethod('NetBanking', this)">NetBanking</button>
            </div>
          </div>
          <div id="pay-card" class="grid2">
            <div class="field"><label>Cardholder</label><input id="pk-holder" class="input" placeholder="Jordan Rivera" /></div>
            <div class="field"><label>Card Number</label><input id="pk-num" class="input" value="4242 4242 4242 4242" /></div>
            <div class="field"><label>Expiry (MM/YY)</label><input id="pk-exp" class="input" value="08/29" /></div>
            <div class="field"><label>CVV</label><input id="pk-cvv" type="password" class="input" value="123" /></div>
          </div>
          <div id="pay-upi" class="field" style="display:none;"><label>UPI ID</label><input id="pk-upi" class="input" placeholder="guest@okaxis" /></div>
          <div id="pay-bank" class="field" style="display:none;"><label>Bank</label><select id="pk-bank" class="select"><option>Horizon National Bank</option><option>Apex Reserve Bank</option></select></div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-secondary" onclick="closeModal('book-modal')">Cancel</button>
          <button type="submit" class="btn btn-accent">Simulate Payment &amp; Confirm</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Booking Details Modal -->
  <div id="details-modal" class="modal-bg">
    <div class="modal">
      <div class="modal-head">
        <div><h3 id="dm-id" style="margin:0;color:var(--brand);font-family:monospace;"></h3><span id="dm-status"></span></div>
        <button class="btn btn-secondary" onclick="closeModal('details-modal')">Close</button>
      </div>
      <div class="modal-body" id="dm-body"></div>
      <div class="modal-foot" id="dm-foot"></div>
    </div>
  </div>

  <div id="toast" class="toast"></div>

<script>
let STATE = { rooms: [], reservations: [], checkIn: '', checkOut: '', storageDir: '' };
let ACTIVE_CATEGORY = 'All';
let SELECTED_ROOM = null;
let PAY_METHOD = 'Card';

function initDates() {
  const d1 = new Date(); d1.setDate(d1.getDate() + 1);
  const d2 = new Date(); d2.setDate(d2.getDate() + 3);
  document.getElementById('q-checkin').value = d1.toISOString().slice(0, 10);
  document.getElementById('q-checkout').value = d2.toISOString().slice(0, 10);
}

function getNights() {
  const a = new Date(document.getElementById('q-checkin').value + 'T00:00:00');
  const b = new Date(document.getElementById('q-checkout').value + 'T00:00:00');
  const diff = Math.round((b - a) / 86400000);
  return diff > 0 ? diff : 0;
}

async function loadState() {
  const ci = document.getElementById('q-checkin').value;
  const co = document.getElementById('q-checkout').value;
  const res = await fetch('/api/state?checkIn=' + encodeURIComponent(ci) + '&checkOut=' + encodeURIComponent(co));
  STATE = await res.json();
  document.getElementById('res-count').textContent = STATE.reservations.filter(r => r.status !== 'Cancelled').length;
  document.getElementById('storage-dir').textContent = STATE.storageDir;
  document.getElementById('raw-json').textContent = JSON.stringify(STATE, null, 2);
  renderRooms();
  renderReservations();
  renderManage();
}

function switchTab(name, btn) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  ['search', 'reservations', 'manage', 'storage'].forEach(id => {
    document.getElementById('tab-' + id).style.display = id === name ? 'block' : 'none';
  });
}

function setCategory(cat, btn) {
  ACTIVE_CATEGORY = cat;
  document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  renderRooms();
}

function renderRooms() {
  const kw = document.getElementById('q-keyword').value.trim().toLowerCase();
  const guests = Number(document.getElementById('q-guests').value);
  const maxRate = Number(document.getElementById('q-rate').value);
  const onlyAvail = document.getElementById('q-only-avail').checked;
  const nights = getNights();

  const filtered = STATE.rooms.filter(r => {
    if (ACTIVE_CATEGORY !== 'All' && r.category !== ACTIVE_CATEGORY) return false;
    if (r.capacity < guests) return false;
    if (r.baseRate > maxRate) return false;
    if (onlyAvail && !r.available) return false;
    if (kw) {
      const hay = [r.roomNumber, r.name, r.category, r.bedType, ...r.amenities].join(' ').toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });

  const grid = document.getElementById('rooms-grid');
  grid.innerHTML = filtered.map(r => {
    const sub = r.baseRate * Math.max(1, nights);
    const total = (sub + sub * r.taxRate + r.serviceFeePerNight * Math.max(1, nights)).toFixed(2);
    const badge = r.operationalStatus !== 'OPERATIONAL'
      ? '<span class="badge err">Maintenance</span>'
      : r.available ? '<span class="badge ok">Available</span>' : '<span class="badge warn">Reserved</span>';
    return `
      <article class="card">
        <div class="visual ${r.category}">
          <div class="row-between"><span class="chip">${r.category}</span>${badge}</div>
          <div style="font-size:.82rem;opacity:.9;">Room #${r.roomNumber} · Floor ${r.floor}</div>
        </div>
        <div class="card-body">
          <div class="row-between">
            <h3 class="card-title">${r.name}</h3>
            <div class="price"><strong>$${r.baseRate}</strong><div style="font-size:.72rem;color:var(--sub);">per night</div></div>
          </div>
          <div style="font-size:.84rem;color:var(--sub);">${r.description}</div>
          <div style="font-size:.8rem;color:var(--sub);">Up to ${r.capacity} guests · ${r.bedType} · ${r.areaSqFt} sq ft</div>
          <div class="tags">
            ${r.perks.slice(0,2).map(p => `<span class="tag perk">${p}</span>`).join('')}
            ${r.amenities.slice(0,3).map(a => `<span class="tag">${a}</span>`).join('')}
          </div>
          <div class="card-foot">
            <span style="font-size:.8rem;color:var(--sub);">${nights > 0 ? `Total (${nights}n): <strong>$${total}</strong>` : 'Select valid dates'}</span>
            <button class="btn btn-primary" ${(!r.available || nights <= 0) ? 'disabled' : ''} onclick="openBookModal('${r.roomNumber}')">
              ${r.available ? 'Book Room' : 'Unavailable'}
            </button>
          </div>
        </div>
      </article>`;
  }).join('') || '<div class="box">No rooms match your current filters.</div>';
}

function openBookModal(roomNumber) {
  SELECTED_ROOM = STATE.rooms.find(r => r.roomNumber === roomNumber);
  if (!SELECTED_ROOM) return;
  const nights = Math.max(1, getNights());
  const sub = SELECTED_ROOM.baseRate * nights;
  const tax = sub * SELECTED_ROOM.taxRate;
  const fee = SELECTED_ROOM.serviceFeePerNight * nights;
  const total = sub + tax + fee;

  document.getElementById('bm-title').textContent = 'Reserve Room #' + SELECTED_ROOM.roomNumber;
  document.getElementById('bm-sub').textContent = `${SELECTED_ROOM.name} (${SELECTED_ROOM.category}) · ${STATE.checkIn} -> ${STATE.checkOut}`;
  document.getElementById('bk-guests').max = SELECTED_ROOM.capacity;
  document.getElementById('bk-guests').value = Math.min(Number(document.getElementById('q-guests').value), SELECTED_ROOM.capacity);
  document.getElementById('bm-err').style.display = 'none';
  document.getElementById('bm-quote').innerHTML = `
    <div class="sum-row"><span>$${SELECTED_ROOM.baseRate.toFixed(2)} x ${nights} nights</span><strong>$${sub.toFixed(2)}</strong></div>
    <div class="sum-row"><span>${SELECTED_ROOM.category} Tax (${Math.round(SELECTED_ROOM.taxRate*100)}%)</span><span>$${tax.toFixed(2)}</span></div>
    <div class="sum-row"><span>Service Fee</span><span>$${fee.toFixed(2)}</span></div>
    <div class="sum-row total"><span>Total Due</span><span>$${total.toFixed(2)}</span></div>
    <div style="font-size:.76rem;color:var(--sub);">${SELECTED_ROOM.cancellationPolicy}</div>`;
  document.getElementById('book-modal').classList.add('open');
}

function setPayMethod(method, btn) {
  PAY_METHOD = method;
  document.querySelectorAll('.pay-opt').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('pay-card').style.display = method === 'Card' ? 'grid' : 'none';
  document.getElementById('pay-upi').style.display = method === 'UPI' ? 'flex' : 'none';
  document.getElementById('pay-bank').style.display = method === 'NetBanking' ? 'flex' : 'none';
}

async function submitBooking(e) {
  e.preventDefault();
  const errEl = document.getElementById('bm-err');
  errEl.style.display = 'none';
  const params = new URLSearchParams({
    roomNumber: SELECTED_ROOM.roomNumber,
    guestName: document.getElementById('bk-name').value,
    guestEmail: document.getElementById('bk-email').value,
    guestPhone: document.getElementById('bk-phone').value,
    guestsCount: document.getElementById('bk-guests').value,
    checkInDate: document.getElementById('q-checkin').value,
    checkOutDate: document.getElementById('q-checkout').value,
    specialRequests: document.getElementById('bk-req').value,
    paymentMethod: PAY_METHOD,
    cardHolder: document.getElementById('pk-holder').value || document.getElementById('bk-name').value,
    cardNumber: document.getElementById('pk-num').value,
    expiry: document.getElementById('pk-exp').value,
    cvv: document.getElementById('pk-cvv').value,
    upiId: document.getElementById('pk-upi').value,
    bankName: document.getElementById('pk-bank').value
  });
  const res = await fetch('/api/bookings', { method: 'POST', body: params });
  const data = await res.json();
  if (!res.ok) {
    errEl.textContent = data.error || 'Booking failed';
    errEl.style.display = 'block';
    return;
  }
  closeModal('book-modal');
  await loadState();
  showToast('Confirmed ' + data.id + ' for Room #' + data.roomNumber);
  openDetails(data.id);
}

function renderReservations() {
  const q = document.getElementById('res-search').value.trim().toLowerCase();
  const list = STATE.reservations.filter(r =>
    !q || [r.id, r.guestName, r.guestEmail, r.roomNumber, r.roomName].join(' ').toLowerCase().includes(q)
  );
  document.getElementById('res-tbody').innerHTML = list.map(r => {
    const cls = r.status === 'Confirmed' ? 'ok' : r.status === 'Checked-In' ? 'info' : 'err';
    return `<tr>
      <td><strong>${r.id}</strong></td>
      <td><strong>${r.guestName}</strong><div style="font-size:.75rem;color:var(--sub);">${r.guestEmail}</div></td>
      <td>Rm #${r.roomNumber} · ${r.roomName} (${r.roomCategory})</td>
      <td>${r.checkInDate} -> ${r.checkOutDate}</td>
      <td><strong>$${r.payment.amountPaid.toFixed(2)}</strong><div style="font-size:.74rem;color:var(--sub);">${r.payment.method} · ${r.payment.status}</div></td>
      <td><span class="badge ${cls}">${r.status}</span></td>
      <td><button class="btn btn-secondary" onclick="openDetails('${r.id}')">Details</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="7">No reservations found.</td></tr>';
}

function openDetails(id) {
  const r = STATE.reservations.find(x => x.id === id);
  if (!r) return;
  const cls = r.status === 'Confirmed' ? 'ok' : r.status === 'Checked-In' ? 'info' : 'err';
  document.getElementById('dm-id').textContent = r.id;
  document.getElementById('dm-status').innerHTML = `<span class="badge ${cls}">${r.status}</span>`;
  document.getElementById('dm-body').innerHTML = `
    <div class="grid2">
      <div class="box"><strong>Guest</strong><span>${r.guestName}</span><span>${r.guestEmail}</span><span>${r.guestPhone} · ${r.guestsCount} guests</span></div>
      <div class="box"><strong>Stay</strong><span>Room #${r.roomNumber} · ${r.roomName}</span><span>${r.roomCategory}</span><span>${r.checkInDate} -> ${r.checkOutDate} (${r.pricing.nights} nights)</span></div>
    </div>
    <div class="box">
      <div class="sum-row"><span>Room Subtotal</span><span>$${r.pricing.subtotal.toFixed(2)}</span></div>
      <div class="sum-row"><span>Occupancy Tax</span><span>$${r.pricing.taxAmount.toFixed(2)}</span></div>
      <div class="sum-row"><span>Service Fee</span><span>$${r.pricing.serviceFee.toFixed(2)}</span></div>
      <div class="sum-row total"><span>Total Paid (${r.payment.status})</span><span>$${r.payment.amountPaid.toFixed(2)}</span></div>
      <div style="font-size:.78rem;color:var(--sub);margin-top:4px;">Txn: ${r.payment.transactionId} · Auth: ${r.payment.authCode} · ${r.payment.method} (${r.payment.maskedAccount})</div>
    </div>
    ${r.status === 'Cancelled' ? `<div class="alert-err" style="display:block;">Cancelled: ${r.cancellationReason} · Refunded: $${r.payment.refundedAmount.toFixed(2)}</div>` : ''}`;

  let foot = `<button class="btn btn-secondary" onclick="window.print()">Print Receipt</button>`;
  if (r.status === 'Confirmed') {
    foot += `<button class="btn btn-primary" onclick="checkIn('${r.id}')">Check In</button>`;
  }
  if (r.status !== 'Cancelled') {
    foot += `<button class="btn btn-danger" onclick="cancelRes('${r.id}', ${r.refundPreview})">Cancel (Refund $${r.refundPreview.toFixed(2)})</button>`;
  }
  document.getElementById('dm-foot').innerHTML = foot;
  document.getElementById('details-modal').classList.add('open');
}

async function cancelRes(id, refund) {
  await fetch('/api/reservations/cancel', { method: 'POST', body: new URLSearchParams({ id, reason: 'Cancelled via Web Portal' }) });
  closeModal('details-modal');
  await loadState();
  showToast('Cancelled ' + id + ' · Refund $' + refund.toFixed(2));
}

async function checkIn(id) {
  await fetch('/api/reservations/checkin', { method: 'POST', body: new URLSearchParams({ id }) });
  closeModal('details-modal');
  await loadState();
  showToast('Checked in ' + id);
}

function renderManage() {
  const availCount = STATE.rooms.filter(r => r.available).length;
  const activeRes = STATE.reservations.filter(r => r.status !== 'Cancelled').length;
  const netRev = STATE.reservations.reduce((s, r) => s + (r.payment.amountPaid - r.payment.refundedAmount), 0);
  document.getElementById('kpi-grid').innerHTML = `
    <div class="kpi"><div>Total Rooms</div><div class="val">${STATE.rooms.length}</div></div>
    <div class="kpi"><div>Available for Dates</div><div class="val">${availCount}</div></div>
    <div class="kpi"><div>Active Bookings</div><div class="val">${activeRes}</div></div>
    <div class="kpi"><div>Net Revenue</div><div class="val">$${netRev.toFixed(0)}</div></div>`;
  document.getElementById('manage-tbody').innerHTML = STATE.rooms.map(r => {
    const isOp = r.operationalStatus === 'OPERATIONAL';
    const nextOp = isOp ? 'MAINTENANCE' : 'OPERATIONAL';
    return `<tr>
      <td><strong>#${r.roomNumber} · ${r.name}</strong></td>
      <td>${r.category}</td>
      <td><input type="number" class="input" style="width:95px;" value="${r.baseRate}" onblur="updateRate('${r.roomNumber}', this.value)" /></td>
      <td>${isOp ? (r.available ? '<span class="badge ok">Available</span>' : '<span class="badge warn">Booked</span>') : '<span class="badge err">Maintenance</span>'}</td>
      <td><button class="btn btn-secondary" onclick="toggleMaint('${r.roomNumber}', '${nextOp}')">${isOp ? 'Set Maintenance' : 'Set Operational'}</button></td>
    </tr>`;
  }).join('');
}

async function addRoom(e) {
  e.preventDefault();
  const params = new URLSearchParams({
    roomNumber: document.getElementById('nr-num').value,
    name: document.getElementById('nr-name').value,
    category: document.getElementById('nr-cat').value,
    baseRate: document.getElementById('nr-rate').value,
    capacity: document.getElementById('nr-cap').value,
    bedType: document.getElementById('nr-bed').value,
    amenities: document.getElementById('nr-am').value
  });
  const res = await fetch('/api/rooms', { method: 'POST', body: params });
  const data = await res.json();
  if (!res.ok) { showToast(data.error || 'Error adding room'); return; }
  e.target.reset();
  await loadState();
  showToast('Added Room #' + data.roomNumber);
}

async function updateRate(roomNumber, baseRate) {
  await fetch('/api/rooms/update', { method: 'POST', body: new URLSearchParams({ roomNumber, baseRate }) });
  await loadState();
  showToast('Updated rate for Room #' + roomNumber);
}

async function toggleMaint(roomNumber, operationalStatus) {
  await fetch('/api/rooms/update', { method: 'POST', body: new URLSearchParams({ roomNumber, operationalStatus }) });
  await loadState();
  showToast('Updated status for Room #' + roomNumber);
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._t);
  window._t = setTimeout(() => { el.style.display = 'none'; }, 3400);
}

initDates();
loadState();
</script>
</body>
</html>
""";
}
