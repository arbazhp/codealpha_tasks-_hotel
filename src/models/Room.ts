export type RoomCategory = 'Standard' | 'Deluxe' | 'Suite';
export type RoomOperationalStatus = 'Operational' | 'Maintenance';

export interface RoomRecord {
  id: string;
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
  operationalStatus: RoomOperationalStatus;
}

export interface PriceBreakdown {
  nights: number;
  nightlyRate: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  serviceFee: number;
  totalAmount: number;
}

/**
 * Abstract base class representing a hotel room.
 * Subclasses specialize tax rules, category perks, and cancellation policies.
 */
export abstract class Room {
  public readonly id: string;
  public roomNumber: string;
  public name: string;
  public floor: number;
  public readonly category: RoomCategory;
  public baseRate: number;
  public capacity: number;
  public bedType: string;
  public areaSqFt: number;
  public amenities: string[];
  public description: string;
  public operationalStatus: RoomOperationalStatus;

  constructor(record: RoomRecord) {
    this.id = record.id;
    this.roomNumber = record.roomNumber;
    this.name = record.name;
    this.floor = record.floor;
    this.category = record.category;
    this.baseRate = record.baseRate;
    this.capacity = record.capacity;
    this.bedType = record.bedType;
    this.areaSqFt = record.areaSqFt;
    this.amenities = [...record.amenities];
    this.description = record.description;
    this.operationalStatus = record.operationalStatus;
  }

  public abstract getTaxRate(): number;
  public abstract getServiceFeePerNight(): number;
  public abstract getCategoryPerks(): string[];
  public abstract getCancellationPolicyText(): string;
  public abstract getRefundRate(hoursUntilCheckIn: number): number;

  public calculatePricing(nights: number): PriceBreakdown {
    const safeNights = Math.max(1, nights);
    const subtotal = roundCurrency(this.baseRate * safeNights);
    const taxRate = this.getTaxRate();
    const taxAmount = roundCurrency(subtotal * taxRate);
    const serviceFee = roundCurrency(this.getServiceFeePerNight() * safeNights);
    const totalAmount = roundCurrency(subtotal + taxAmount + serviceFee);

    return {
      nights: safeNights,
      nightlyRate: this.baseRate,
      subtotal,
      taxRate,
      taxAmount,
      serviceFee,
      totalAmount,
    };
  }

  public isOperational(): boolean {
    return this.operationalStatus === 'Operational';
  }

  public toRecord(): RoomRecord {
    return {
      id: this.id,
      roomNumber: this.roomNumber,
      name: this.name,
      floor: this.floor,
      category: this.category,
      baseRate: this.baseRate,
      capacity: this.capacity,
      bedType: this.bedType,
      areaSqFt: this.areaSqFt,
      amenities: [...this.amenities],
      description: this.description,
      operationalStatus: this.operationalStatus,
    };
  }
}

export class StandardRoom extends Room {
  constructor(record: Omit<RoomRecord, 'category'> & { category?: RoomCategory }) {
    super({ ...record, category: 'Standard' });
  }

  public getTaxRate(): number {
    return 0.12;
  }

  public getServiceFeePerNight(): number {
    return 12;
  }

  public getCategoryPerks(): string[] {
    return ['Complimentary Wi-Fi', 'Daily Housekeeping', '24/7 Front Desk'];
  }

  public getCancellationPolicyText(): string {
    return '100% refund up to 24h before check-in; 50% refund inside 24h.';
  }

  public getRefundRate(hoursUntilCheckIn: number): number {
    return hoursUntilCheckIn >= 24 ? 1.0 : 0.5;
  }
}

export class DeluxeRoom extends Room {
  constructor(record: Omit<RoomRecord, 'category'> & { category?: RoomCategory }) {
    super({ ...record, category: 'Deluxe' });
  }

  public getTaxRate(): number {
    return 0.14;
  }

  public getServiceFeePerNight(): number {
    return 18;
  }

  public getCategoryPerks(): string[] {
    return [
      'Artisan Breakfast Included',
      'City Skyline Balcony',
      'Late Checkout (1 PM)',
      'Espresso Bar',
    ];
  }

  public getCancellationPolicyText(): string {
    return '100% refund up to 48h before check-in; 75% refund inside 48h.';
  }

  public getRefundRate(hoursUntilCheckIn: number): number {
    return hoursUntilCheckIn >= 48 ? 1.0 : 0.75;
  }
}

export class SuiteRoom extends Room {
  constructor(record: Omit<RoomRecord, 'category'> & { category?: RoomCategory }) {
    super({ ...record, category: 'Suite' });
  }

  public getTaxRate(): number {
    return 0.18;
  }

  public getServiceFeePerNight(): number {
    return 25;
  }

  public getCategoryPerks(): string[] {
    return [
      'Private Lounge & Concierge',
      'Airport Chauffeur Transfer',
      'Spa Thermal Access',
      'Breakfast & Evening Canapes',
    ];
  }

  public getCancellationPolicyText(): string {
    return '100% flexible refund up to 12h before check-in; 80% refund thereafter.';
  }

  public getRefundRate(hoursUntilCheckIn: number): number {
    return hoursUntilCheckIn >= 12 ? 1.0 : 0.8;
  }
}

export class RoomFactory {
  public static fromRecord(record: RoomRecord): Room {
    switch (record.category) {
      case 'Standard':
        return new StandardRoom(record);
      case 'Deluxe':
        return new DeluxeRoom(record);
      case 'Suite':
        return new SuiteRoom(record);
      default:
        return new StandardRoom(record);
    }
  }
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
