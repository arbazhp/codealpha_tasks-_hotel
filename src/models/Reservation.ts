import { PaymentProcessor, type PaymentRecord } from './Payment';
import { type PriceBreakdown, type RoomCategory } from './Room';

export type ReservationStatus = 'Confirmed' | 'Checked-In' | 'Cancelled';

export interface ReservationRecord {
  id: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  roomCategory: RoomCategory;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestsCount: number;
  checkInDate: string;
  checkOutDate: string;
  pricing: PriceBreakdown;
  specialRequests: string;
  status: ReservationStatus;
  payment: PaymentRecord;
  createdAt: string;
  cancelledAt?: string;
  cancellationReason?: string;
}

/**
 * Domain entity representing a room reservation, its date span, pricing, and lifecycle.
 */
export class Reservation {
  public readonly id: string;
  public readonly roomId: string;
  public roomNumber: string;
  public roomName: string;
  public roomCategory: RoomCategory;
  public guestName: string;
  public guestEmail: string;
  public guestPhone: string;
  public guestsCount: number;
  public checkInDate: string;
  public checkOutDate: string;
  public pricing: PriceBreakdown;
  public specialRequests: string;
  public status: ReservationStatus;
  public payment: PaymentRecord;
  public readonly createdAt: string;
  public cancelledAt?: string;
  public cancellationReason?: string;

  constructor(record: ReservationRecord) {
    this.id = record.id;
    this.roomId = record.roomId;
    this.roomNumber = record.roomNumber;
    this.roomName = record.roomName;
    this.roomCategory = record.roomCategory;
    this.guestName = record.guestName;
    this.guestEmail = record.guestEmail;
    this.guestPhone = record.guestPhone;
    this.guestsCount = record.guestsCount;
    this.checkInDate = record.checkInDate;
    this.checkOutDate = record.checkOutDate;
    this.pricing = { ...record.pricing };
    this.specialRequests = record.specialRequests;
    this.status = record.status;
    this.payment = { ...record.payment };
    this.createdAt = record.createdAt;
    this.cancelledAt = record.cancelledAt;
    this.cancellationReason = record.cancellationReason;
  }

  public isActive(): boolean {
    return this.status === 'Confirmed' || this.status === 'Checked-In';
  }

  /**
   * Standard hotel interval overlap check: [checkIn, checkOut)
   * Allows same-day turnover when one guest checks out and another checks in.
   */
  public overlaps(startDate: string, endDate: string): boolean {
    if (!this.isActive()) {
      return false;
    }
    return this.checkInDate < endDate && startDate < this.checkOutDate;
  }

  public hoursUntilCheckIn(now = new Date()): number {
    const checkInMs = new Date(`${this.checkInDate}T14:00:00`).getTime();
    return (checkInMs - now.getTime()) / (1000 * 60 * 60);
  }

  public cancel(refundAmount: number, reason = 'Cancelled by guest'): void {
    if (this.status === 'Cancelled') {
      throw new Error('Reservation is already cancelled.');
    }
    this.status = 'Cancelled';
    this.cancelledAt = new Date().toISOString();
    this.cancellationReason = reason;
    this.payment = PaymentProcessor.refund(this.payment, refundAmount);
  }

  public markCheckedIn(): void {
    if (this.status !== 'Confirmed') {
      throw new Error('Only confirmed reservations can be checked in.');
    }
    this.status = 'Checked-In';
  }

  public toRecord(): ReservationRecord {
    return {
      id: this.id,
      roomId: this.roomId,
      roomNumber: this.roomNumber,
      roomName: this.roomName,
      roomCategory: this.roomCategory,
      guestName: this.guestName,
      guestEmail: this.guestEmail,
      guestPhone: this.guestPhone,
      guestsCount: this.guestsCount,
      checkInDate: this.checkInDate,
      checkOutDate: this.checkOutDate,
      pricing: { ...this.pricing },
      specialRequests: this.specialRequests,
      status: this.status,
      payment: { ...this.payment },
      createdAt: this.createdAt,
      cancelledAt: this.cancelledAt,
      cancellationReason: this.cancellationReason,
    };
  }

  public static fromRecord(record: ReservationRecord): Reservation {
    return new Reservation(record);
  }
}

export function calculateNights(checkInDate: string, checkOutDate: string): number {
  const start = new Date(`${checkInDate}T00:00:00`).getTime();
  const end = new Date(`${checkOutDate}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return 0;
  }
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function formatIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
