import React from 'react';
import { Student } from '../types';

interface StudentTableProps {
  students: Student[];
  onEdit: (s: Student) => void;
  onDelete: (id: number) => void;
}

const letterColors: Record<string, string> = {
  A: '#22c55e', B: '#84cc16', C: '#eab308', D: '#f97316', F: '#ef4444',
};

const StudentTable: React.FC<StudentTableProps> = ({ students, onEdit, onDelete }) => {
  if (students.length === 0) {
    return (
      <div style={styles.empty}>
        <div style={styles.emptyIcon}>🎓</div>
        <p style={styles.emptyText}>No students yet. Add one to get started!</p>
      </div>
    );
  }

  const sorted = [...students].sort((a, b) => b.grade - a.grade);

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Rank</th>
            <th style={styles.th}>Name</th>
            <th style={styles.th}>Subject</th>
            <th style={styles.th}>Score</th>
            <th style={styles.th}>Grade</th>
            <th style={styles.th}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((s, i) => (
            <tr key={s.id} style={{ ...styles.tr, background: i % 2 === 0 ? '#1e293b' : '#162032' }}>
              <td style={styles.td}>
                <span style={styles.rank}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                </span>
              </td>
              <td style={styles.td}>
                <span style={styles.nameCell}>{s.name}</span>
              </td>
              <td style={styles.td}>
                <span style={styles.subjectBadge}>{s.subject}</span>
              </td>
              <td style={styles.td}>
                <div style={styles.scoreWrapper}>
                  <span style={styles.score}>{s.grade}</span>
                  <div style={styles.bar}>
                    <div
                      style={{
                        ...styles.barFill,
                        width: `${s.grade}%`,
                        background: letterColors[s.letterGrade] || '#6366f1',
                      }}
                    />
                  </div>
                </div>
              </td>
              <td style={styles.td}>
                <span
                  style={{
                    ...styles.letterBadge,
                    color: letterColors[s.letterGrade] || '#6366f1',
                    borderColor: letterColors[s.letterGrade] || '#6366f1',
                  }}
                >
                  {s.letterGrade}
                </span>
              </td>
              <td style={styles.td}>
                <div style={styles.actions}>
                  <button onClick={() => onEdit(s)} style={styles.editBtn}>✏️</button>
                  <button onClick={() => onDelete(s.id)} style={styles.deleteBtn}>🗑️</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default StudentTable;

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    overflowX: 'auto',
    borderRadius: 12,
    border: '1px solid #334155',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 14,
  },
  th: {
    padding: '14px 16px',
    textAlign: 'left',
    color: '#64748b',
    fontWeight: 700,
    textTransform: 'uppercase',
    fontSize: 12,
    letterSpacing: '0.07em',
    background: '#0f172a',
    borderBottom: '1px solid #334155',
  },
  tr: {
    borderBottom: '1px solid #1e293b',
    transition: 'background 0.15s',
  },
  td: {
    padding: '12px 16px',
    color: '#e2e8f0',
    verticalAlign: 'middle',
  },
  rank: {
    fontWeight: 700,
    color: '#94a3b8',
  },
  nameCell: {
    fontWeight: 600,
    color: '#f1f5f9',
  },
  subjectBadge: {
    background: '#1e3a5f',
    color: '#7dd3fc',
    borderRadius: 6,
    padding: '3px 10px',
    fontSize: 12,
    fontWeight: 600,
  },
  scoreWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  score: {
    fontWeight: 700,
    color: '#f1f5f9',
    fontSize: 15,
  },
  bar: {
    height: 4,
    background: '#1e293b',
    borderRadius: 4,
    width: 80,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    transition: 'width 0.5s ease',
  },
  letterBadge: {
    border: '2px solid',
    borderRadius: 6,
    padding: '2px 10px',
    fontWeight: 800,
    fontSize: 15,
    letterSpacing: '0.05em',
  },
  actions: {
    display: 'flex',
    gap: 6,
  },
  editBtn: {
    background: '#1e3a5f',
    border: 'none',
    borderRadius: 6,
    padding: '6px 10px',
    cursor: 'pointer',
    fontSize: 15,
  },
  deleteBtn: {
    background: '#3b1f1f',
    border: 'none',
    borderRadius: 6,
    padding: '6px 10px',
    cursor: 'pointer',
    fontSize: 15,
  },
  empty: {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#475569',
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
  },
};
