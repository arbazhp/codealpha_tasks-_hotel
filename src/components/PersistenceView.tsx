import React, { useRef } from 'react';
import { Database, Download, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import { type RoomRecord } from '../models/Room';
import { type ReservationRecord } from '../models/Reservation';
import {
  FileIOService,
  type HotelDatabaseSnapshot,
  type StorageBackendMode,
} from '../services/StorageEngine';

interface PersistenceViewProps {
  storageMode: StorageBackendMode;
  rooms: RoomRecord[];
  reservations: ReservationRecord[];
  onImportSnapshot: (snapshot: HotelDatabaseSnapshot) => Promise<void>;
  onResetSeed: () => Promise<void>;
  onNotify: (message: string) => void;
}

export const PersistenceView: React.FC<PersistenceViewProps> = ({
  storageMode,
  rooms,
  reservations,
  onImportSnapshot,
  onResetSeed,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const modeLabel =
    storageMode === 'sqlite-api'
      ? 'Python SQLite Database + Server JSON File I/O (Connected)'
      : storageMode === 'indexeddb'
        ? 'Browser IndexedDB Object Store + File I/O Export/Import'
        : 'Browser LocalStorage + File I/O Export/Import';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const snapshot = await FileIOService.parseSnapshotFile(file);
      await onImportSnapshot(snapshot);
      onNotify(`Imported ${snapshot.rooms.length} rooms and ${snapshot.reservations.length} reservations.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to import JSON snapshot.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <section>
      <div className="section-header">
        <div>
          <h2 className="section-title">Database & File I/O Storage</h2>
          <p className="section-sub">
            Inspect persisted OOP records, export or import JSON/CSV files, or connect to the local Python SQLite server.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Active Persistence Driver</div>
          <div style={{ fontWeight: 700, color: 'var(--brand)', marginTop: 8, fontSize: '1rem' }}>
            <Database size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
            {modeLabel}
          </div>
          <div className="kpi-hint" style={{ marginTop: 6 }}>
            Run <span className="mono">python3 backend/server.py</span> to sync with SQLite + disk JSON files.
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Stored Entities</div>
          <div className="kpi-value">
            {rooms.length} / {reservations.length}
          </div>
          <div className="kpi-hint">Rooms / Reservations serialized</div>
        </div>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              FileIOService.exportJsonSnapshot(rooms, reservations);
              onNotify('Exported JSON database snapshot.');
            }}
          >
            <Download size={15} /> Export JSON Snapshot
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              FileIOService.exportReservationsCsv(reservations);
              onNotify('Exported reservations CSV ledger.');
            }}
          >
            <FileSpreadsheet size={15} /> Export Reservations CSV
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} /> Import JSON Snapshot
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              void onResetSeed();
            }}
          >
            <RotateCcw size={15} /> Reset Sample Data
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div className="kpi-label" style={{ marginBottom: 10 }}>
          Live Persisted JSON State Preview
        </div>
        <pre className="code-block">
          {JSON.stringify(
            {
              storageMode,
              roomsCount: rooms.length,
              reservationsCount: reservations.length,
              rooms: rooms.map((r) => ({
                id: r.id,
                roomNumber: r.roomNumber,
                category: r.category,
                baseRate: r.baseRate,
                operationalStatus: r.operationalStatus,
              })),
              reservations,
            },
            null,
            2
          )}
        </pre>
      </div>
    </section>
  );
};
