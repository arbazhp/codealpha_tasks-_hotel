import { PaymentProcessor, type PaymentInput } from '../models/Payment';
import {
  calculateNights,
  Reservation,
  type ReservationRecord,
} from '../models/Reservation';
import {
  Room,
  RoomFactory,
  type RoomCategory,
  type RoomOperationalStatus,
  type RoomRecord,
  roundCurrency,
} from '../models/Room';
import {
  ApiStorageAdapter,
  IndexedDBAdapter,
  type HotelDatabaseSnapshot,
  type IStorageAdapter,
  type StorageBackendMode,
} from './StorageEngine';

export interface SearchCriteria {
  query: string;
  category: RoomCategory | 'All';
  checkInDate: string;
  checkOutDate: string;
  guests: number;
  maxNightlyRate: number;
  onlyAvailable: boolean;
}

export interface CreateBookingInput {
  roomId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestsCount: number;
  checkInDate: string;
  checkOutDate: string;
  specialRequests: string;
  payment: Omit<PaymentInput, 'amount'>;
}

export interface AddRoomInput {
  roomNumber: string;
  name: string;
  floor: number;
  category: RoomCategory;
  baseRate: number;
  capacity: number;
  bedType: string;
  areaSqFt: number;
  amenities: string[];
  description: string;
}

export interface HotelMetrics {
  totalRooms: number;
  operationalRooms: number;
  availableForDates: number;
  activeReservations: number;
  cancelledReservations: number;
  netRevenue: number;
  occupancyRate: number;
}

/**
 * Central OOP coordinator for room inventory, availability, bookings, payments, and persistence.
 */
export class HotelManager {
  private rooms: Room[] = [];
  private reservations: Reservation[] = [];
  private adapter: IStorageAdapter;

  constructor(adapter?: IStorageAdapter) {
    this.adapter = adapter ?? new IndexedDBAdapter();
  }

  public async initialize(): Promise<void> {
    if (await ApiStorageAdapter.isAvailable()) {
      this.adapter = new ApiStorageAdapter();
    } else {
      this.adapter = new IndexedDBAdapter();
    }
    const state = await this.adapter.loadAll();
    this.hydrate(state.rooms, state.reservations);
  }

  public getStorageMode(): StorageBackendMode {
    return this.adapter.mode;
  }

  public getRooms(): Room[] {
    return [...this.rooms].sort((a, b) => a.roomNumber.localeCompare(b.roomNumber));
  }

  public getReservations(): Reservation[] {
    return [...this.reservations].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public isRoomAvailable(roomId: string, checkInDate: string, checkOutDate: string): boolean {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room || !room.isOperational()) {
      return false;
    }
    if (calculateNights(checkInDate, checkOutDate) <= 0) {
      return false;
    }
    return !this.reservations.some(
      (res) => res.roomId === roomId && res.overlaps(checkInDate, checkOutDate)
    );
  }

  public searchRooms(criteria: SearchCriteria): Room[] {
    const normalizedQuery = criteria.query.trim().toLowerCase();

    return this.getRooms().filter((room) => {
      if (criteria.category !== 'All' && room.category !== criteria.category) {
        return false;
      }
      if (room.capacity < criteria.guests) {
        return false;
      }
      if (room.baseRate > criteria.maxNightlyRate) {
        return false;
      }
      if (
        criteria.onlyAvailable &&
        !this.isRoomAvailable(room.id, criteria.checkInDate, criteria.checkOutDate)
      ) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = [
          room.roomNumber,
          room.name,
          room.category,
          room.bedType,
          room.description,
          ...room.amenities,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });
  }

  public async createReservation(input: CreateBookingInput): Promise<Reservation> {
    const room = this.rooms.find((r) => r.id === input.roomId);
    if (!room) {
      throw new Error('Selected room could not be found.');
    }
    if (!room.isOperational()) {
      throw new Error(`Room ${room.roomNumber} is currently under maintenance.`);
    }
    const nights = calculateNights(input.checkInDate, input.checkOutDate);
    if (nights <= 0) {
      throw new Error('Check-out date must be after check-in date.');
    }
    if (input.guestsCount < 1 || input.guestsCount > room.capacity) {
      throw new Error(`Room ${room.roomNumber} accommodates up to ${room.capacity} guests.`);
    }
    if (!input.guestName.trim() || !input.guestEmail.trim()) {
      throw new Error('Guest full name and email address are required.');
    }
    if (!this.isRoomAvailable(room.id, input.checkInDate, input.checkOutDate)) {
      throw new Error(
        `Room ${room.roomNumber} is already reserved for ${input.checkInDate} to ${input.checkOutDate}.`
      );
    }

    const pricing = room.calculatePricing(nights);
    const payment = PaymentProcessor.authorize({
      ...input.payment,
      amount: pricing.totalAmount,
    });

    const reservation = new Reservation({
      id: this.nextReservationId(),
      roomId: room.id,
      roomNumber: room.roomNumber,
      roomName: room.name,
      roomCategory: room.category,
      guestName: input.guestName.trim(),
      guestEmail: input.guestEmail.trim(),
      guestPhone: input.guestPhone.trim() || 'Not provided',
      guestsCount: input.guestsCount,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      pricing,
      specialRequests: input.specialRequests.trim(),
      status: 'Confirmed',
      payment,
      createdAt: new Date().toISOString(),
    });

    this.reservations.unshift(reservation);
    await this.persist();
    return reservation;
  }

  public previewRefund(reservationId: string): { refundRate: number; refundAmount: number } {
    const reservation = this.reservations.find((r) => r.id === reservationId);
    if (!reservation) {
      return { refundRate: 0, refundAmount: 0 };
    }
    const room = this.rooms.find((r) => r.id === reservation.roomId);
    const refundRate = room ? room.getRefundRate(reservation.hoursUntilCheckIn()) : 1;
    const refundAmount = roundCurrency(reservation.payment.amountPaid * refundRate);
    return { refundRate, refundAmount };
  }

  public async cancelReservation(reservationId: string, reason?: string): Promise<Reservation> {
    const reservation = this.reservations.find((r) => r.id === reservationId);
    if (!reservation) {
      throw new Error('Reservation not found.');
    }
    const { refundAmount } = this.previewRefund(reservationId);
    reservation.cancel(refundAmount, reason?.trim() || 'Cancelled by guest');
    await this.persist();
    return reservation;
  }

  public async checkInReservation(reservationId: string): Promise<Reservation> {
    const reservation = this.reservations.find((r) => r.id === reservationId);
    if (!reservation) {
      throw new Error('Reservation not found.');
    }
    reservation.markCheckedIn();
    await this.persist();
    return reservation;
  }

  public async addRoom(input: AddRoomInput): Promise<Room> {
    const trimmedNumber = input.roomNumber.trim();
    if (!trimmedNumber) {
      throw new Error('Room number is required.');
    }
    if (this.rooms.some((r) => r.roomNumber.toLowerCase() === trimmedNumber.toLowerCase())) {
      throw new Error(`Room ${trimmedNumber} already exists.`);
    }
    if (input.baseRate <= 0) {
      throw new Error('Nightly rate must be positive.');
    }

    const room = RoomFactory.fromRecord({
      id: `rm-${trimmedNumber}-${Date.now().toString(36)}`,
      roomNumber: trimmedNumber,
      name: input.name.trim() || `${input.category} Room ${trimmedNumber}`,
      floor: Math.max(1, input.floor),
      category: input.category,
      baseRate: roundCurrency(input.baseRate),
      capacity: Math.max(1, input.capacity),
      bedType: input.bedType.trim() || '1 Queen Bed',
      areaSqFt: Math.max(180, input.areaSqFt),
      amenities: input.amenities.length > 0 ? input.amenities : ['High-Speed Wi-Fi', 'Smart TV'],
      description:
        input.description.trim() || `Newly added ${input.category.toLowerCase()} accommodation.`,
      operationalStatus: 'Operational',
    });

    this.rooms.push(room);
    await this.persist();
    return room;
  }

  public async updateRoom(
    roomId: string,
    patch: Partial<{ baseRate: number; operationalStatus: RoomOperationalStatus }>
  ): Promise<Room> {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) {
      throw new Error('Room not found.');
    }
    if (typeof patch.baseRate === 'number' && patch.baseRate > 0) {
      room.baseRate = roundCurrency(patch.baseRate);
    }
    if (patch.operationalStatus) {
      room.operationalStatus = patch.operationalStatus;
    }
    await this.persist();
    return room;
  }

  public getMetrics(checkInDate: string, checkOutDate: string): HotelMetrics {
    const operationalRooms = this.rooms.filter((r) => r.isOperational()).length;
    const availableForDates = this.rooms.filter((r) =>
      this.isRoomAvailable(r.id, checkInDate, checkOutDate)
    ).length;
    const activeReservations = this.reservations.filter((r) => r.isActive()).length;
    const cancelledReservations = this.reservations.filter((r) => r.status === 'Cancelled').length;
    const netRevenue = roundCurrency(
      this.reservations.reduce(
        (sum, r) => sum + (r.payment.amountPaid - r.payment.refundedAmount),
        0
      )
    );
    const bookedForDates = Math.max(0, operationalRooms - availableForDates);
    const occupancyRate =
      operationalRooms > 0 ? Math.round((bookedForDates / operationalRooms) * 100) : 0;

    return {
      totalRooms: this.rooms.length,
      operationalRooms,
      availableForDates,
      activeReservations,
      cancelledReservations,
      netRevenue,
      occupancyRate,
    };
  }

  public getSnapshotRecords(): { rooms: RoomRecord[]; reservations: ReservationRecord[] } {
    return {
      rooms: this.rooms.map((r) => r.toRecord()),
      reservations: this.reservations.map((r) => r.toRecord()),
    };
  }

  public async importSnapshot(snapshot: HotelDatabaseSnapshot): Promise<void> {
    this.hydrate(snapshot.rooms, snapshot.reservations);
    await this.persist();
  }

  public async resetToSeed(): Promise<void> {
    const state = await this.adapter.reset();
    this.hydrate(state.rooms, state.reservations);
  }

  public findRoomById(roomId: string): Room | undefined {
    return this.rooms.find((r) => r.id === roomId);
  }

  private hydrate(roomRecords: RoomRecord[], reservationRecords: ReservationRecord[]): void {
    this.rooms = roomRecords.map((r) => RoomFactory.fromRecord(r));
    this.reservations = reservationRecords.map((r) => Reservation.fromRecord(r));
  }

  private async persist(): Promise<void> {
    const { rooms, reservations } = this.getSnapshotRecords();
    await this.adapter.saveAll(rooms, reservations);
  }

  private nextReservationId(): string {
    const maxNumeric = this.reservations.reduce((max, r) => {
      const match = /^RES-(\d+)$/.exec(r.id);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 2040);
    return `RES-${maxNumeric + 1}`;
  }
}
