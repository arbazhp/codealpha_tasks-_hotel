import React, { useMemo, useState } from 'react';
import { Ban, Eye, Search, UserCheck } from 'lucide-react';
import { Reservation, type ReservationStatus } from '../models/Reservation';

interface ReservationsViewProps {
  reservations: Reservation[];
  onViewDetails: (reservation: Reservation) => void;
  onQuickCancel: (reservation: Reservation) => void;
  onCheckIn: (reservationId: string) => Promise<void>;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  reservations,
  onViewDetails,
  onQuickCancel,
  onCheckIn,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | ReservationStatus>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.guestName.toLowerCase().includes(q) ||
        r.guestEmail.toLowerCase().includes(q) ||
        r.roomNumber.toLowerCase().includes(q) ||
        r.roomName.toLowerCase().includes(q)
      );
    });
  }, [reservations, statusFilter, query]);

  return (
    <section>
      <div className="section-header">
        <div>
          <h2 className="section-title">Reservations & Guest Bookings</h2>
          <p className="section-sub">
            Inspect payment receipts, check guests in, or cancel reservations to release room availability.
          </p>
        </div>
        <div style={{ minWidth: 260, position: 'relative' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: 12, color: 'var(--ink-muted)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder="Search ID, guest, room..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="filter-bar">
        <div className="pill-group">
          {(['All', 'Confirmed', 'Checked-In', 'Cancelled'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={`pill ${statusFilter === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
        <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          Showing {filtered.length} of {reservations.length} reservations
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 600 }}>No matching reservations found.</p>
          <p style={{ margin: '6px 0 0', fontSize: '0.85rem' }}>
            Try adjusting your filter or create a new booking from Search & Book.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Guest</th>
                <th>Room & Category</th>
                <th>Dates</th>
                <th>Payment</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((res) => {
                const statusClass =
                  res.status === 'Confirmed'
                    ? 'confirmed'
                    : res.status === 'Checked-In'
                      ? 'checkedin'
                      : 'cancelled';

                return (
                  <tr key={res.id}>
                    <td>
                      <strong className="mono">{res.id}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {res.pricing.nights} {res.pricing.nights === 1 ? 'night' : 'nights'}
                      </div>
                    </td>
                    <td>
                      <strong>{res.guestName}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        {res.guestEmail}
                      </div>
                    </td>
                    <td>
                      <strong>
                        Rm {res.roomNumber} · {res.roomName}
                      </strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        {res.roomCategory}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: '0.8rem' }}>
                      {res.checkInDate}
                      <br />→ {res.checkOutDate}
                    </td>
                    <td>
                      <strong>${res.payment.amountPaid.toFixed(2)}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {res.payment.method} · {res.payment.status}
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${statusClass}`}>{res.status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onViewDetails(res)}
                        >
                          <Eye size={14} /> Details
                        </button>
                        {res.status === 'Confirmed' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onCheckIn(res.id)}
                          >
                            <UserCheck size={14} /> Check In
                          </button>
                        )}
                        {res.isActive() && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => onQuickCancel(res)}
                          >
                            <Ban size={14} /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
