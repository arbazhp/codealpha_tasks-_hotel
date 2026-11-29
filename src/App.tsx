9import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Database,
  Hotel,
  KeyRound,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { BookingDetailsModal } from './components/BookingDetailsModal';
import { BookingModal } from './components/BookingModal';
import { ManageRoomsView } from './components/ManageRoomsView';
import { PersistenceView } from './components/PersistenceView';
import { ReservationsView } from './components/ReservationsView';
import { RoomCard } from './components/RoomCard';
import { calculateNights, formatIsoDateOffset, Reservation } from './models/Reservation';
import { Room, type RoomCategory, type RoomOperationalStatus } from './models/Room';
import {
  type AddRoomInput,
  type CreateBookingInput,
  HotelManager,
} from './services/HotelManager';
import { type HotelDatabaseSnapshot } from './services/StorageEngine';

type ActiveTab = 'search' | 'reservations' | 'manage' | 'persistence';

export const App: React.FC = () => {
  const managerRef = useRef<HotelManager>(new HotelManager());
  const [, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('search');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | RoomCategory>('All');
  const [checkInDate, setCheckInDate] = useState(() => formatIsoDateOffset(1));
  const [checkOutDate, setCheckOutDate] = useState(() => formatIsoDateOffset(3));
  const [guests, setGuests] = useState(2);
  const [maxNightlyRate, setMaxNightlyRate] = useState(700);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [bookingRoom, setBookingRoom] = useState<Room | null>(null);
  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const forceRefresh = () => setRevision((r) => r + 1);

  useEffect(() => {
    let active = true;
    void managerRef.current.initialize().then(() => {
      if (active) {
        setLoading(false);
        forceRefresh();
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const manager = managerRef.current;
  const nights = useMemo(
    () => calculateNights(checkInDate, checkOutDate),
    [checkInDate, checkOutDate]
  );

  const rooms = manager.getRooms();
  const reservations = manager.getReservations();
  const activeReservationsCount = reservations.filter((r) => r.isActive()).length;

  const filteredRooms = manager.searchRooms({
    query,
    category,
    checkInDate,
    checkOutDate,
    guests,
    maxNightlyRate,
    onlyAvailable,
  });

  const metrics = manager.getMetrics(checkInDate, checkOutDate);
  const storageMode = manager.getStorageMode();
  const snapshotRecords = manager.getSnapshotRecords();

  const selectedReservation: Reservation | undefined = selectedReservationId
    ? reservations.find((r) => r.id === selectedReservationId)
    : undefined;

  const handleCreateBooking = async (input: CreateBookingInput) => {
    const created = await manager.createReservation(input);
    setBookingRoom(null);
    forceRefresh();
    setSelectedReservationId(created.id);
    notify(`Reservation ${created.id} confirmed for Room ${created.roomNumber}.`);
  };

  const handleCancelReservation = async (reservationId: string, reason: string) => {
    const cancelled = await manager.cancelReservation(reservationId, reason);
    forceRefresh();
    notify(
      `Reservation ${cancelled.id} cancelled. Refund of $${cancelled.payment.refundedAmount.toFixed(2)} processed.`
    );
  };

  const handleCheckIn = async (reservationId: string) => {
    const updated = await manager.checkInReservation(reservationId);
    forceRefresh();
    notify(`Guest checked into Room ${updated.roomNumber} (${updated.id}).`);
  };

  const handleAddRoom = async (input: AddRoomInput) => {
    const added = await manager.addRoom(input);
    forceRefresh();
    notify(`Added Room ${added.roomNumber} (${added.category}).`);
  };

  const handleUpdateRoom = async (
    roomId: string,
    patch: Partial<{ baseRate: number; operationalStatus: RoomOperationalStatus }>
  ) => {
    const updated = await manager.updateRoom(roomId, patch);
    forceRefresh();
    notify(`Updated Room ${updated.roomNumber}.`);
  };

  const handleImportSnapshot = async (snapshot: HotelDatabaseSnapshot) => {
    await manager.importSnapshot(snapshot);
    forceRefresh();
  };

  const handleResetSeed = async () => {
    await manager.resetToSeed();
    forceRefresh();
    notify('Restored default hotel rooms and sample reservations.');
  };

  if (loading) {
    return (
      <div className="app-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center', color: 'var(--brand)' }}>
          <Hotel size={36} />
          <h2 style={{ margin: '10px 0 4px' }}>Loading Aurelia Grand</h2>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            Initializing room inventory & persistence layer...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <Hotel size={20} />
            </div>
            <div>
              <h1 className="brand-title">Aurelia Grand</h1>
              <span className="brand-sub">Hotel Reservation & Room Management</span>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Primary Navigation">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'search' ? 'active' : ''}`}
              onClick={() => setActiveTab('search')}
            >
              <Search size={15} /> Search & Book
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'reservations' ? 'active' : ''}`}
              onClick={() => setActiveTab('reservations')}
            >
              <CalendarCheck size={15} /> Reservations
              <span className="nav-badge">{activeReservationsCount}</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'manage' ? 'active' : ''}`}
              onClick={() => setActiveTab('manage')}
            >
              <KeyRound size={15} /> Manage Rooms
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'persistence' ? 'active' : ''}`}
              onClick={() => setActiveTab('persistence')}
            >
              <Database size={15} /> DB & File I/O
            </button>
          </nav>

          <div className="storage-pill" title="Active Database Adapter">
            <span className={`status-dot ${storageMode === 'sqlite-api' ? '' : 'local'}`} />
            {storageMode === 'sqlite-api' ? 'SQLite + File I/O' : 'IndexedDB + File I/O'}
          </div>
        </div>
      </header>

      <main className="main-content">
        {activeTab === 'search' && (
          <>
            <section className="hero-banner">
              <div className="hero-eyebrow">
                <Sparkles size={13} /> Curated Stays Across Standard, Deluxe & Suite
              </div>
              <h2 className="hero-title">Find & Reserve Your Ideal Room</h2>
              <p className="hero-copy">
                Live date-range availability, polymorphic category pricing, instant simulated checkout,
                and flexible reservation management.
              </p>

              <div className="search-panel">
                <div className="field">
                  <label htmlFor="search-query">
                    <Search size={12} /> Keyword / Room
                  </label>
                  <input
                    id="search-query"
                    className="input"
                    placeholder="Balcony, suite, 202..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="search-checkin">Check-In</label>
                  <input
                    id="search-checkin"
                    type="date"
                    className="input"
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="search-checkout">Check-Out</label>
                  <input
                    id="search-checkout"
                    type="date"
                    className="input"
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="search-guests">
                    <Users size={12} /> Guests
                  </label>
                  <select
                    id="search-guests"
                    className="select"
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="search-max-rate">
                    <SlidersHorizontal size={12} /> Max Rate: ${maxNightlyRate}
                  </label>
                  <input
                    id="search-max-rate"
                    type="range"
                    min={120}
                    max={700}
                    step={20}
                    value={maxNightlyRate}
                    onChange={(e) => setMaxNightlyRate(Number(e.target.value))}
                  />
                </div>
              </div>
            </section>

            <div className="filter-bar">
              <div className="pill-group" role="tablist" aria-label="Room Categories">
                {(['All', 'Standard', 'Deluxe', 'Suite'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`pill ${category === cat ? 'active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat === 'All' ? `All Categories (${rooms.length})` : cat}
                  </button>
                ))}
              </div>

              <div className="filter-controls">
                <label className="toggle-check">
                  <input
                    type="checkbox"
                    checked={onlyAvailable}
                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                  />
                  Only show available rooms ({metrics.availableForDates})
                </label>
              </div>
            </div>

            {nights <= 0 && (
              <div className="alert error" style={{ marginBottom: 18 }}>
                Please choose a check-out date after the check-in date to check room availability.
              </div>
            )}

            {filteredRooms.length === 0 ? (
              <div className="empty-state">
                <p style={{ margin: 0, fontWeight: 600 }}>
                  No rooms match your current filters.
                </p>
                <p style={{ margin: '6px 0 14px', fontSize: '0.86rem' }}>
                  Try widening your budget slider, changing category, or adjusting guest count.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setQuery('');
                    setCategory('All');
                    setGuests(1);
                    setMaxNightlyRate(700);
                    setOnlyAvailable(false);
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="rooms-grid">
                {filteredRooms.map((room) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    nights={nights}
                    available={manager.isRoomAvailable(room.id, checkInDate, checkOutDate)}
                    onBook={(selected) => setBookingRoom(selected)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'reservations' && (
          <ReservationsView
            reservations={reservations}
            onViewDetails={(res) => setSelectedReservationId(res.id)}
            onQuickCancel={(res) => setSelectedReservationId(res.id)}
            onCheckIn={handleCheckIn}
          />
        )}

        {activeTab === 'manage' && (
          <ManageRoomsView
            rooms={rooms}
            metrics={metrics}
            checkInDate={checkInDate}
            checkOutDate={checkOutDate}
            isAvailableForDates={(roomId) =>
              manager.isRoomAvailable(roomId, checkInDate, checkOutDate)
            }
            onAddRoom={handleAddRoom}
            onUpdateRoom={handleUpdateRoom}
          />
        )}

        {activeTab === 'persistence' && (
          <PersistenceView
            storageMode={storageMode}
            rooms={snapshotRecords.rooms}
            reservations={snapshotRecords.reservations}
            onImportSnapshot={handleImportSnapshot}
            onResetSeed={handleResetSeed}
            onNotify={notify}
          />
        )}
      </main>

      {bookingRoom && (
        <BookingModal
          room={bookingRoom}
          initialCheckIn={checkInDate}
          initialCheckOut={checkOutDate}
          initialGuests={guests}
          onClose={() => setBookingRoom(null)}
          onConfirmBooking={handleCreateBooking}
        />
      )}

      {selectedReservation && (
        <BookingDetailsModal
          reservation={selectedReservation}
          room={manager.findRoomById(selectedReservation.roomId)}
          refundPreview={manager.previewRefund(selectedReservation.id)}
          onClose={() => setSelectedReservationId(null)}
          onCancelReservation={handleCancelReservation}
          onCheckIn={handleCheckIn}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default App;
