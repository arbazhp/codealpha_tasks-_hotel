import { type RoomRecord } from '../models/Room';
import { type ReservationRecord } from '../models/Reservation';
import { createSeedReservations, SEED_ROOMS } from '../data/seedData';

export interface HotelDatabaseSnapshot {
  version: number;
  exportedAt: string;
  rooms: RoomRecord[];
  reservations: ReservationRecord[];
}

export type StorageBackendMode = 'sqlite-api' | 'indexeddb' | 'localstorage';

export interface IStorageAdapter {
  readonly mode: StorageBackendMode;
  loadAll(): Promise<{ rooms: RoomRecord[]; reservations: ReservationRecord[] }>;
  saveAll(rooms: RoomRecord[], reservations: ReservationRecord[]): Promise<void>;
  reset(): Promise<{ rooms: RoomRecord[]; reservations: ReservationRecord[] }>;
}

const DB_NAME = 'aurelia_hotel_db';
const DB_VERSION = 1;
const STORE_NAME = 'hotel_state';
const STATE_KEY = 'snapshot';
const LS_KEY = 'aurelia_hotel_snapshot_v1';

/**
 * Browser IndexedDB persistence adapter with transparent localStorage fallback.
 */
export class IndexedDBAdapter implements IStorageAdapter {
  public mode: StorageBackendMode = 'indexeddb';

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    });
  }

  public async loadAll(): Promise<{ rooms: RoomRecord[]; reservations: ReservationRecord[] }> {
    try {
      const db = await this.openDatabase();
      const snapshot = await new Promise<HotelDatabaseSnapshot | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve(req.result as HotelDatabaseSnapshot | undefined);
        req.onerror = () => reject(req.error);
      });
      db.close();

      if (snapshot && Array.isArray(snapshot.rooms) && Array.isArray(snapshot.reservations)) {
        return { rooms: snapshot.rooms, reservations: snapshot.reservations };
      }
    } catch {
      this.mode = 'localstorage';
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as HotelDatabaseSnapshot;
        return { rooms: parsed.rooms, reservations: parsed.reservations };
      }
    }

    const seeded = {
      rooms: SEED_ROOMS.map((r) => ({ ...r, amenities: [...r.amenities] })),
      reservations: createSeedReservations(),
    };
    await this.saveAll(seeded.rooms, seeded.reservations);
    return seeded;
  }

  public async saveAll(rooms: RoomRecord[], reservations: ReservationRecord[]): Promise<void> {
    const snapshot: HotelDatabaseSnapshot = {
      version: 1,
      exportedAt: new Date().toISOString(),
      rooms,
      reservations,
    };

    try {
      localStorage.setItem(LS_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota errors on backup mirror
    }

    try {
      const db = await this.openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(snapshot, STATE_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      db.close();
      this.mode = 'indexeddb';
    } catch {
      this.mode = 'localstorage';
    }
  }

  public async reset(): Promise<{ rooms: RoomRecord[]; reservations: ReservationRecord[] }> {
    const seeded = {
      rooms: SEED_ROOMS.map((r) => ({ ...r, amenities: [...r.amenities] })),
      reservations: createSeedReservations(),
    };
    await this.saveAll(seeded.rooms, seeded.reservations);
    return seeded;
  }
}

/**
 * Connects to the Python SQLite + JSON File I/O backend when running locally.
 */
export class ApiStorageAdapter implements IStorageAdapter {
  public readonly mode: StorageBackendMode = 'sqlite-api';
  private readonly baseUrl: string;

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
  }

  public static async isAvailable(baseUrl = '/api'): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 900);
      const res = await fetch(`${baseUrl}/health`, { signal: controller.signal });
      window.clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  }

  public async loadAll(): Promise<{ rooms: RoomRecord[]; reservations: ReservationRecord[] }> {
    const res = await fetch(`${this.baseUrl}/state`);
    if (!res.ok) {
      throw new Error('Failed to load state from SQLite backend.');
    }
    return (await res.json()) as { rooms: RoomRecord[]; reservations: ReservationRecord[] };
  }

  public async saveAll(rooms: RoomRecord[], reservations: ReservationRecord[]): Promise<void> {
    const res = await fetch(`${this.baseUrl}/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rooms, reservations }),
    });
    if (!res.ok) {
      throw new Error('Failed to persist state to SQLite backend.');
    }
  }

  public async reset(): Promise<{ rooms: RoomRecord[]; reservations: ReservationRecord[] }> {
    const res = await fetch(`${this.baseUrl}/reset`, { method: 'POST' });
    if (!res.ok) {
      throw new Error('Failed to reset SQLite database.');
    }
    return (await res.json()) as { rooms: RoomRecord[]; reservations: ReservationRecord[] };
  }
}

/**
 * File I/O helper for exporting and importing JSON snapshots and CSV ledgers.
 */
export class FileIOService {
  public static exportJsonSnapshot(rooms: RoomRecord[], reservations: ReservationRecord[]): void {
    const payload: HotelDatabaseSnapshot = {
      version: 1,
      exportedAt: new Date().toISOString(),
      rooms,
      reservations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    FileIOService.triggerDownload(blob, `hotel-db-snapshot-${todayStamp()}.json`);
  }

  public static exportReservationsCsv(reservations: ReservationRecord[]): void {
    const headers = [
      'BookingID',
      'RoomNumber',
      'Category',
      'GuestName',
      'GuestEmail',
      'CheckIn',
      'CheckOut',
      'Nights',
      'Status',
      'PaymentMethod',
      'TransactionID',
      'AmountPaid',
      'RefundedAmount',
    ];
    const rows = reservations.map((r) => [
      r.id,
      r.roomNumber,
      r.roomCategory,
      r.guestName,
      r.guestEmail,
      r.checkInDate,
      r.checkOutDate,
      String(r.pricing.nights),
      r.status,
      r.payment.method,
      r.payment.transactionId,
      r.payment.amountPaid.toFixed(2),
      r.payment.refundedAmount.toFixed(2),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    FileIOService.triggerDownload(blob, `hotel-reservations-${todayStamp()}.csv`);
  }

  public static parseSnapshotFile(file: File): Promise<HotelDatabaseSnapshot> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as HotelDatabaseSnapshot;
          if (!Array.isArray(parsed.rooms) || !Array.isArray(parsed.reservations)) {
            reject(new Error('Invalid snapshot JSON: missing rooms or reservations array.'));
            return;
          }
          resolve(parsed);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Could not parse JSON file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read selected file.'));
      reader.readAsText(file);
    });
  }

  private static triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }
}

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
