import React, { useState } from 'react';
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Printer,
  Receipt,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { Reservation } from '../models/Reservation';
import { Room } from '../models/Room';

interface BookingDetailsModalProps {
  reservation: Reservation;
  room?: Room;
  refundPreview: { refundRate: number; refundAmount: number };
  onClose: () => void;
  onCancelReservation: (reservationId: string, reason: string) => Promise<void>;
  onCheckIn: (reservationId: string) => Promise<void>;
}

export const BookingDetailsModal: React.FC<BookingDetailsModalProps> = ({
  reservation,
  room,
  refundPreview,
  onClose,
  onCancelReservation,
  onCheckIn,
}) => {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('Change of travel plans');
  const [busy, setBusy] = useState(false);

  const statusClass =
    reservation.status === 'Confirmed'
      ? 'confirmed'
      : reservation.status === 'Checked-In'
        ? 'checkedin'
        : 'cancelled';

  const handleCancel = async () => {
    setBusy(true);
    try {
      await onCancelReservation(reservation.id, cancelReason);
      setConfirmingCancel(false);
    } finally {
      setBusy(false);
    }
  };

  const handleCheckIn = async () => {
    setBusy(true);
    try {
      await onCheckIn(reservation.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Booking Details">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 className="modal-title mono" style={{ fontSize: '1.35rem' }}>
                {reservation.id}
              </h2>
              <span className={`status-badge ${statusClass}`}>{reservation.status}</span>
            </div>
            <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Booked on {new Date(reservation.createdAt).toLocaleString()}
            </span>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <div className="summary-box">
              <div className="kpi-label">Guest Information</div>
              <strong>{reservation.guestName}</strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                {reservation.guestEmail}
              </span>
              <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                {reservation.guestPhone} · {reservation.guestsCount}{' '}
                {reservation.guestsCount === 1 ? 'Guest' : 'Guests'}
              </span>
            </div>

            <div className="summary-box">
              <div className="kpi-label">Room & Schedule</div>
              <strong>
                Room {reservation.roomNumber} — {reservation.roomName}
              </strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                Category: {reservation.roomCategory}
              </span>
              <span
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <CalendarDays size={14} />
                {reservation.checkInDate} → {reservation.checkOutDate} ({reservation.pricing.nights}{' '}
                {reservation.pricing.nights === 1 ? 'night' : 'nights'})
              </span>
            </div>
          </div>

          {reservation.specialRequests && (
            <div className="alert info">
              <Sparkles size={16} />
              <span>
                <strong>Special Requests:</strong> {reservation.specialRequests}
              </span>
            </div>
          )}

          {room && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {room.getCategoryPerks().map((perk) => (
                <span key={perk} className="amenity-tag">
                  <CheckCircle2 size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                  {perk}
                </span>
              ))}
            </div>
          )}

          <div className="summary-box">
            <div className="kpi-label" style={{ marginBottom: 4 }}>
              <Receipt size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              Itemized Invoice & Payment Simulation Receipt
            </div>
            <div className="summary-row">
              <span>
                Room Charge (${reservation.pricing.nightlyRate.toFixed(2)} ×{' '}
                {reservation.pricing.nights} nights)
              </span>
              <span>${reservation.pricing.subtotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Taxes ({Math.round(reservation.pricing.taxRate * 100)}%)</span>
              <span>${reservation.pricing.taxAmount.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Service Fee</span>
              <span>${reservation.pricing.serviceFee.toFixed(2)}</span>
            </div>
            <div className="summary-row total">
              <span>Total Paid ({reservation.payment.status})</span>
              <span>${reservation.payment.amountPaid.toFixed(2)}</span>
            </div>
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 10,
                marginTop: 4,
                fontSize: '0.8rem',
                color: 'var(--ink-muted)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 6,
              }}
            >
              <div>
                Transaction ID: <span className="mono">{reservation.payment.transactionId}</span>
              </div>
              <div>
                Auth Code: <span className="mono">{reservation.payment.authCode}</span>
              </div>
              <div>
                Method: {reservation.payment.method} ({reservation.payment.maskedAccount})
              </div>
              <div>Paid At: {new Date(reservation.payment.paidAt).toLocaleString()}</div>
            </div>
          </div>

          {reservation.status === 'Cancelled' && (
            <div className="alert error">
              <Ban size={16} />
              <div>
                <strong>Reservation Cancelled</strong> on{' '}
                {reservation.cancelledAt
                  ? new Date(reservation.cancelledAt).toLocaleString()
                  : 'N/A'}
                <div>Reason: {reservation.cancellationReason || 'Cancelled by guest'}</div>
                <div>
                  Refund Issued: <strong>${reservation.payment.refundedAmount.toFixed(2)}</strong>
                </div>
              </div>
            </div>
          )}

          {confirmingCancel && reservation.isActive() && (
            <div className="summary-box" style={{ borderColor: '#fca5a5', background: '#fff5f5' }}>
              <strong style={{ color: 'var(--danger)' }}>Confirm Reservation Cancellation</strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                Per {reservation.roomCategory} policy, you will receive a{' '}
                <strong>{Math.round(refundPreview.refundRate * 100)}%</strong> refund (
                <strong>${refundPreview.refundAmount.toFixed(2)}</strong>) and Room{' '}
                {reservation.roomNumber} will immediately reopen for these dates.
              </span>
              <div className="field">
                <label htmlFor="cancel-reason">Cancellation Reason</label>
                <input
                  id="cancel-reason"
                  className="input"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => setConfirmingCancel(false)}
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={handleCancel}
                >
                  {busy ? 'Cancelling...' : 'Confirm Cancel & Refund'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={15} /> Print Receipt
          </button>
          {reservation.status === 'Confirmed' && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={handleCheckIn}
            >
              <UserCheck size={15} /> Mark Checked-In
            </button>
          )}
          {reservation.isActive() && !confirmingCancel && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy}
              onClick={() => setConfirmingCancel(true)}
            >
              <Ban size={15} /> Cancel Reservation
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
