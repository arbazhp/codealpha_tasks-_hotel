import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { PaymentProcessor, type PaymentMethod } from '../models/Payment';
import { calculateNights } from '../models/Reservation';
import { Room } from '../models/Room';
import { type CreateBookingInput } from '../services/HotelManager';

interface BookingModalProps {
  room: Room;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  onClose: () => void;
  onConfirmBooking: (input: CreateBookingInput) => Promise<void>;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  room,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  onClose,
  onConfirmBooking,
}) => {
  const [step, setStep] = useState<'details' | 'payment'>('details');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestsCount, setGuestsCount] = useState(Math.min(initialGuests, room.capacity));
  const [checkInDate, setCheckInDate] = useState(initialCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(initialCheckOut);
  const [specialRequests, setSpecialRequests] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('Horizon National Bank');

  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const nights = useMemo(
    () => calculateNights(checkInDate, checkOutDate),
    [checkInDate, checkOutDate]
  );
  const pricing = useMemo(() => room.calculatePricing(Math.max(1, nights)), [room, nights]);

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Please enter guest full name and email address.');
      return;
    }
    if (nights <= 0) {
      setError('Check-out date must be at least 1 night after check-in.');
      return;
    }
    if (!cardHolder.trim()) {
      setCardHolder(guestName.trim());
    }
    setStep('payment');
  };

  const formatCardInput = (raw: string): string => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (raw: string): string => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const handleSimulatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = PaymentProcessor.validate({
      method: paymentMethod,
      amount: pricing.totalAmount,
      cardHolder,
      cardNumber,
      expiry,
      cvv,
      upiId,
      bankName,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setProcessing(true);
    try {
      // Brief simulated payment gateway handshake
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      await onConfirmBooking({
        roomId: room.id,
        guestName,
        guestEmail,
        guestPhone,
        guestsCount,
        checkInDate,
        checkOutDate,
        specialRequests,
        payment: {
          method: paymentMethod,
          cardHolder,
          cardNumber,
          expiry,
          cvv,
          upiId,
          bankName,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment or booking failed.');
      setProcessing(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Reserve Room">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {step === 'details' ? 'Complete Your Reservation' : 'Simulated Payment Checkout'}
            </h2>
            <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Room {room.roomNumber} · {room.name} ({room.category})
            </span>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {step === 'details' ? (
          <form onSubmit={handleContinueToPayment}>
            <div className="modal-body">
              {error && (
                <div className="alert error">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="guest-name">Guest Full Name *</label>
                  <input
                    id="guest-name"
                    className="input"
                    required
                    placeholder="e.g. Jordan Rivera"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="guest-email">Email Address *</label>
                  <input
                    id="guest-email"
                    type="email"
                    className="input"
                    required
                    placeholder="jordan@example.com"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="guest-phone">Phone Number</label>
                  <input
                    id="guest-phone"
                    className="input"
                    placeholder="+1 555-0100"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="guest-count">Guests (Max {room.capacity})</label>
                  <select
                    id="guest-count"
                    className="select"
                    value={guestsCount}
                    onChange={(e) => setGuestsCount(Number(e.target.value))}
                  >
                    {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="booking-checkin">Check-in Date</label>
                  <input
                    id="booking-checkin"
                    type="date"
                    className="input"
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="booking-checkout">Check-out Date</label>
                  <input
                    id="booking-checkout"
                    type="date"
                    className="input"
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="special-requests">Special Requests</label>
                <input
                  id="special-requests"
                  className="input"
                  placeholder="Early check-in, hypoallergenic bedding, airport pickup..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                />
              </div>

              <div className="summary-box">
                <div className="summary-row">
                  <span>
                    ${room.baseRate.toFixed(2)} × {Math.max(0, nights)}{' '}
                    {nights === 1 ? 'night' : 'nights'}
                  </span>
                  <strong>${nights > 0 ? pricing.subtotal.toFixed(2) : '0.00'}</strong>
                </div>
                <div className="summary-row">
                  <span>
                    {room.category} Occupancy Tax ({Math.round(pricing.taxRate * 100)}%)
                  </span>
                  <span>${nights > 0 ? pricing.taxAmount.toFixed(2) : '0.00'}</span>
                </div>
                <div className="summary-row">
                  <span>Hospitality & Service Fee</span>
                  <span>${nights > 0 ? pricing.serviceFee.toFixed(2) : '0.00'}</span>
                </div>
                <div className="summary-row total">
                  <span>Total Due</span>
                  <span>${nights > 0 ? pricing.totalAmount.toFixed(2) : '0.00'}</span>
                </div>
              </div>

              <div className="alert info">
                <ShieldCheck size={16} />
                <span>{room.getCancellationPolicyText()}</span>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={nights <= 0}>
                Proceed to Payment (${pricing.totalAmount.toFixed(2)})
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSimulatePayment}>
            <div className="modal-body">
              {error && (
                <div className="alert error">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <div className="payment-methods">
                <button
                  type="button"
                  className={`payment-option ${paymentMethod === 'Card' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('Card')}
                >
                  <CreditCard size={18} />
                  Credit / Debit Card
                </button>
                <button
                  type="button"
                  className={`payment-option ${paymentMethod === 'UPI' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('UPI')}
                >
                  <Smartphone size={18} />
                  UPI Instant
                </button>
                <button
                  type="button"
                  className={`payment-option ${paymentMethod === 'NetBanking' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('NetBanking')}
                >
                  <Building2 size={18} />
                  NetBanking
                </button>
              </div>

              {paymentMethod === 'Card' && (
                <>
                  <div className="card-preview">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.78rem',
                        opacity: 0.8,
                      }}
                    >
                      <span>AURELIA PAY GATEWAY (SANDBOX)</span>
                      <span>VISA / MASTERCARD</span>
                    </div>
                    <div className="mono" style={{ fontSize: '1.15rem', letterSpacing: '0.1em' }}>
                      {cardNumber || '•••• •••• •••• 4242'}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.82rem',
                      }}
                    >
                      <span>{(cardHolder || guestName || 'CARDHOLDER NAME').toUpperCase()}</span>
                      <span className="mono">{expiry || 'MM/YY'}</span>
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="card-holder">Name on Card</label>
                      <input
                        id="card-holder"
                        className="input"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Jordan Rivera"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="card-number">Card Number</label>
                      <input
                        id="card-number"
                        className="input mono"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                        placeholder="4242 4242 4242 4242"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="card-expiry">Expiry (MM/YY)</label>
                      <input
                        id="card-expiry"
                        className="input mono"
                        value={expiry}
                        onChange={(e) => setExpiry(formatExpiryInput(e.target.value))}
                        placeholder="08/29"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="card-cvv">CVV</label>
                      <input
                        id="card-cvv"
                        type="password"
                        className="input mono"
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="123"
                      />
                    </div>
                  </div>
                </>
              )}

              {paymentMethod === 'UPI' && (
                <div className="field">
                  <label htmlFor="upi-id">UPI Virtual Payment Address</label>
                  <input
                    id="upi-id"
                    className="input mono"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="guestname@okaxis"
                  />
                </div>
              )}

              {paymentMethod === 'NetBanking' && (
                <div className="field">
                  <label htmlFor="bank-select">Select Participating Bank</label>
                  <select
                    id="bank-select"
                    className="select"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  >
                    <option value="Horizon National Bank">Horizon National Bank</option>
                    <option value="Apex Reserve Bank">Apex Reserve Bank</option>
                    <option value="Metro Commercial Bank">Metro Commercial Bank</option>
                    <option value="Global Trust Financial">Global Trust Financial</option>
                  </select>
                </div>
              )}

              <div className="summary-box">
                <div className="summary-row total" style={{ borderTop: 'none', marginTop: 0, paddingTop: 0 }}>
                  <span>Authorized Charge</span>
                  <span>${pricing.totalAmount.toFixed(2)}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  <Lock size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
                  Simulated transaction: generates a verified receipt without charging a real account.
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={processing}
                onClick={() => {
                  setError(null);
                  setStep('details');
                }}
              >
                <ArrowLeft size={15} /> Back
              </button>
              <button type="submit" className="btn btn-accent" disabled={processing}>
                {processing ? 'Authorizing Payment...' : `Pay $${pricing.totalAmount.toFixed(2)} & Confirm`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
