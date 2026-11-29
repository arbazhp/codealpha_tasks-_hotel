import React, { useState } from 'react';
import { Plus, Wrench, CheckCircle2 } from 'lucide-react';
import { Room, type RoomCategory, type RoomOperationalStatus } from '../models/Room';
import { type AddRoomInput, type HotelMetrics } from '../services/HotelManager';

interface ManageRoomsViewProps {
  rooms: Room[];
  metrics: HotelMetrics;
  checkInDate: string;
  checkOutDate: string;
  isAvailableForDates: (roomId: string) => boolean;
  onAddRoom: (input: AddRoomInput) => Promise<void>;
  onUpdateRoom: (
    roomId: string,
    patch: Partial<{ baseRate: number; operationalStatus: RoomOperationalStatus }>
  ) => Promise<void>;
}

export const ManageRoomsView: React.FC<ManageRoomsViewProps> = ({
  rooms,
  metrics,
  checkInDate,
  checkOutDate,
  isAvailableForDates,
  onAddRoom,
  onUpdateRoom,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [roomNumber, setRoomNumber] = useState('');
  const [name, setName] = useState('');
  const [floor, setFloor] = useState(2);
  const [category, setCategory] = useState<RoomCategory>('Standard');
  const [baseRate, setBaseRate] = useState(145);
  const [capacity, setCapacity] = useState(2);
  const [bedType, setBedType] = useState('1 Queen Bed');
  const [areaSqFt, setAreaSqFt] = useState(340);
  const [amenitiesText, setAmenitiesText] = useState('High-Speed Wi-Fi, Smart TV, Espresso Bar');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await onAddRoom({
        roomNumber,
        name,
        floor,
        category,
        baseRate,
        capacity,
        bedType,
        areaSqFt,
        amenities: amenitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        description,
      });
      setRoomNumber('');
      setName('');
      setDescription('');
      setShowAddForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add room.');
    }
  };

  return (
    <section>
      <div className="section-header">
        <div>
          <h2 className="section-title">Room Inventory & Operations</h2>
          <p className="section-sub">
            Add new categorized rooms, adjust nightly rates, and manage maintenance availability.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddForm((prev) => !prev)}
        >
          <Plus size={16} /> {showAddForm ? 'Hide Form' : 'Add New Room'}
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Inventory</div>
          <div className="kpi-value">{metrics.totalRooms}</div>
          <div className="kpi-hint">{metrics.operationalRooms} operational rooms</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Available ({checkInDate})</div>
          <div className="kpi-value">{metrics.availableForDates}</div>
          <div className="kpi-hint">
            {metrics.occupancyRate}% occupancy for {checkInDate} → {checkOutDate}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Bookings</div>
          <div className="kpi-value">{metrics.activeReservations}</div>
          <div className="kpi-hint">{metrics.cancelledReservations} cancelled</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Net Collected Revenue</div>
          <div className="kpi-value">${metrics.netRevenue.toFixed(0)}</div>
          <div className="kpi-hint">After simulated refunds</div>
        </div>
      </div>

      {showAddForm && (
        <form
          className="card"
          style={{ padding: 20, marginBottom: 24, gap: 14 }}
          onSubmit={handleCreate}
        >
          <h3 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--brand)' }}>
            Register New Hotel Room
          </h3>
          {error && <div className="alert error">{error}</div>}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="new-room-num">Room Number *</label>
              <input
                id="new-room-num"
                className="input"
                required
                placeholder="e.g. 305"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="new-room-name">Room Title *</label>
              <input
                id="new-room-name"
                className="input"
                required
                placeholder="e.g. Parkview Corner Deluxe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="new-room-cat">Category</label>
              <select
                id="new-room-cat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as RoomCategory)}
              >
                <option value="Standard">Standard</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Suite">Suite</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="new-room-rate">Nightly Rate ($)</label>
              <input
                id="new-room-rate"
                type="number"
                min={40}
                className="input"
                value={baseRate}
                onChange={(e) => setBaseRate(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="new-room-floor">Floor</label>
              <input
                id="new-room-floor"
                type="number"
                min={1}
                className="input"
                value={floor}
                onChange={(e) => setFloor(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="new-room-cap">Max Guests</label>
              <input
                id="new-room-cap"
                type="number"
                min={1}
                max={10}
                className="input"
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="new-room-bed">Bed Configuration</label>
              <input
                id="new-room-bed"
                className="input"
                value={bedType}
                onChange={(e) => setBedType(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="new-room-area">Area (sq ft)</label>
              <input
                id="new-room-area"
                type="number"
                min={180}
                className="input"
                value={areaSqFt}
                onChange={(e) => setAreaSqFt(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="new-room-amenities">Amenities (comma-separated)</label>
            <input
              id="new-room-amenities"
              className="input"
              value={amenitiesText}
              onChange={(e) => setAmenitiesText(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="new-room-desc">Description</label>
            <input
              id="new-room-desc"
              className="input"
              placeholder="Highlights, view, and interior style..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowAddForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Room to Database
            </button>
          </div>
        </form>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Room</th>
              <th>Category</th>
              <th>Capacity & Bed</th>
              <th>Nightly Rate ($)</th>
              <th>Selected Window</th>
              <th>Operations</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => {
              const available = isAvailableForDates(room.id);
              const isOperational = room.isOperational();

              return (
                <tr key={room.id}>
                  <td>
                    <strong>
                      #{room.roomNumber} · {room.name}
                    </strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      Floor {room.floor} · {room.areaSqFt} sq ft
                    </div>
                  </td>
                  <td>
                    <span className="amenity-tag" style={{ fontWeight: 600 }}>
                      {room.category}
                    </span>
                  </td>
                  <td>
                    {room.capacity} guests · {room.bedType}
                  </td>
                  <td>
                    <input
                      type="number"
                      min={40}
                      className="input mono"
                      style={{ width: 104, padding: '6px 9px' }}
                      defaultValue={room.baseRate}
                      onBlur={(e) => {
                        const nextRate = Number(e.target.value);
                        if (nextRate > 0 && nextRate !== room.baseRate) {
                          void onUpdateRoom(room.id, { baseRate: nextRate });
                        }
                      }}
                    />
                  </td>
                  <td>
                    {!isOperational ? (
                      <span className="status-badge maintenance">Maintenance</span>
                    ) : available ? (
                      <span className="status-badge available">Available</span>
                    ) : (
                      <span className="status-badge occupied">Booked</span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${isOperational ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() =>
                        void onUpdateRoom(room.id, {
                          operationalStatus: isOperational ? 'Maintenance' : 'Operational',
                        })
                      }
                    >
                      {isOperational ? (
                        <>
                          <Wrench size={14} /> Set Maintenance
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={14} /> Set Operational
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
