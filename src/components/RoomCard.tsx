import React from 'react';
import { BedDouble, CheckCircle2, Maximize2, Sparkles, Users, Wrench, XCircle } from 'lucide-react';
import { Room } from '../models/Room';

interface RoomCardProps {
  room: Room;
  available: boolean;
  nights: number;
  onBook: (room: Room) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({ room, available, nights, onBook }) => {
  const pricing = room.calculatePricing(nights);
  const perks = room.getCategoryPerks();

  const statusBadge = !room.isOperational() ? (
    <span className="status-badge maintenance">
      <Wrench size={12} /> Maintenance
    </span>
  ) : available ? (
    <span className="status-badge available">
      <CheckCircle2 size={12} /> Available
    </span>
  ) : (
    <span className="status-badge occupied">
      <XCircle size={12} /> Reserved
    </span>
  );

  return (
    <article className="card room-card">
      <div className={`room-visual ${room.category}`}>
        <div className="room-visual-top">
          <span className="category-chip">{room.category}</span>
          {statusBadge}
        </div>
        <div className="room-number-label mono">
          Room {room.roomNumber} · Floor {room.floor}
        </div>
      </div>

      <div className="room-body">
        <div className="room-title-row">
          <h3 className="room-name">{room.name}</h3>
          <div className="room-price">
            <strong>${room.baseRate}</strong>
            <span>per night</span>
          </div>
        </div>

        <p className="room-desc">{room.description}</p>

        <div className="room-meta">
          <span>
            <Users size={14} /> Up to {room.capacity} guests
          </span>
          <span>
            <BedDouble size={14} /> {room.bedType}
          </span>
          <span>
            <Maximize2 size={14} /> {room.areaSqFt} sq ft
          </span>
        </div>

        <div className="amenity-list">
          {perks.slice(0, 2).map((perk) => (
            <span
              key={perk}
              className="amenity-tag"
              style={{ background: 'var(--accent-soft)', color: '#845b15', fontWeight: 600 }}
            >
              <Sparkles size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              {perk}
            </span>
          ))}
          {room.amenities.slice(0, 3).map((item) => (
            <span key={item} className="amenity-tag">
              {item}
            </span>
          ))}
        </div>

        <div className="room-footer">
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            {nights > 0 ? (
              <>
                Est. total ({nights} {nights === 1 ? 'night' : 'nights'}):{' '}
                <strong style={{ color: 'var(--ink)' }}>${pricing.totalAmount.toFixed(2)}</strong>
              </>
            ) : (
              'Select valid dates to quote'
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!available || nights <= 0}
            onClick={() => onBook(room)}
          >
            {available ? 'Book Room' : 'Unavailable'}
          </button>
        </div>
      </div>
    </article>
  );
};
