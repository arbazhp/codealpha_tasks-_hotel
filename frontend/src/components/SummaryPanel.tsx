import React from 'react';
import { SummaryReport } from '../types';

interface SummaryPanelProps {
  report: SummaryReport;
}

const GRADE_COLORS: Record<string, string> = {
  A: '#22c55e', B: '#84cc16', C: '#eab308', D: '#f97316', F: '#ef4444',
};

const StatCard: React.FC<{ label: string; value: string | number; icon: string; color: string }> = ({
  label, value, icon, color
}) => (
  <div style={{ ...styles.statCard, borderColor: color + '44', background: color + '11' }}>
    <div style={styles.statIcon}>{icon}</div>
    <div style={styles.statValue}>{value}</div>
    <div style={styles.statLabel}>{label}</div>
  </div>
);

const SummaryPanel: React.FC<SummaryPanelProps> = ({ report }) => {
  const dist = report.gradeDistribution || {};
  const total = Object.values(dist).reduce((a, b) => a + Number(b), 0);

  return (
    <div style={styles.wrapper}>
      <h2 style={styles.title}>📊 Summary Report</h2>

      {report.totalStudents === 0 ? (
        <p style={styles.noData}>Add students to see the summary report.</p>
      ) : (
        <>
          {/* Stat Cards */}
          <div style={styles.statsGrid}>
            <StatCard label="Total Students" value={report.totalStudents} icon="👥" color="#6366f1" />
            <StatCard label="Class Average" value={`${report.average}%`} icon="📈" color="#22c55e" />
            <StatCard label="Highest Score" value={`${report.highest}%`} icon="🏆" color="#eab308" />
            <StatCard label="Lowest Score" value={`${report.lowest}%`} icon="📉" color="#ef4444" />
          </div>

          {/* Top Student */}
          {report.topStudentName && (
            <div style={styles.topStudent}>
              <span style={styles.topIcon}>🌟</span>
              <div>
                <div style={styles.topLabel}>Top Performer</div>
                <div style={styles.topName}>{report.topStudentName}</div>
              </div>
              <div style={styles.topScore}>{report.topStudentGrade}%</div>
            </div>
          )}

          {/* Grade Distribution */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Grade Distribution</h3>
            {['A', 'B', 'C', 'D', 'F'].map(letter => {
              const count = Number(dist[letter] || 0);
              const pct = total > 0 ? (count / total) * 100 : 0;
              return (
                <div key={letter} style={styles.distRow}>
                  <span style={{ ...styles.distLetter, color: GRADE_COLORS[letter] }}>
                    {letter}
                  </span>
                  <div style={styles.distBarBg}>
                    <div
                      style={{
                        ...styles.distBarFill,
                        width: `${pct}%`,
                        background: GRADE_COLORS[letter],
                      }}
                    />
                  </div>
                  <span style={styles.distCount}>{count}</span>
                </div>
              );
            })}
          </div>

          {/* Average Badge */}
          <div style={styles.averageBadge}>
            <div style={styles.averageLabel}>Class Standing</div>
            <div style={styles.averageValue}>
              {report.average >= 90 ? '🎉 Excellent!' :
               report.average >= 80 ? '👍 Very Good' :
               report.average >= 70 ? '🙂 Good' :
               report.average >= 60 ? '⚠️ Needs Improvement' :
               '🚨 Critical — Intervention Required'}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SummaryPanel;

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    background: '#1e293b',
    borderRadius: 16,
    padding: 28,
    border: '1px solid #334155',
  },
  title: {
    fontSize: 20,
    fontWeight: 700,
    color: '#f1f5f9',
    marginBottom: 20,
  },
  noData: {
    color: '#475569',
    fontSize: 15,
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    borderRadius: 12,
    border: '1px solid',
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  statIcon: { fontSize: 22 },
  statValue: { fontSize: 24, fontWeight: 800, color: '#f1f5f9' },
  statLabel: { fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' },
  topStudent: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    background: '#0f172a',
    borderRadius: 12,
    padding: '14px 18px',
    marginBottom: 20,
    border: '1px solid #334155',
  },
  topIcon: { fontSize: 28 },
  topLabel: { fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 },
  topName: { fontSize: 17, fontWeight: 700, color: '#f1f5f9' },
  topScore: {
    marginLeft: 'auto',
    fontSize: 22,
    fontWeight: 800,
    color: '#eab308',
  },
  section: { marginBottom: 20 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 700,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.07em',
    marginBottom: 12,
  },
  distRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  distLetter: {
    width: 20,
    fontWeight: 800,
    fontSize: 15,
    textAlign: 'center',
  },
  distBarBg: {
    flex: 1,
    height: 10,
    background: '#0f172a',
    borderRadius: 5,
    overflow: 'hidden',
  },
  distBarFill: {
    height: '100%',
    borderRadius: 5,
    transition: 'width 0.5s ease',
  },
  distCount: {
    width: 24,
    textAlign: 'right',
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: 600,
  },
  averageBadge: {
    background: 'linear-gradient(135deg, #1e3a5f, #1e293b)',
    border: '1px solid #3b82f6',
    borderRadius: 12,
    padding: '14px 18px',
  },
  averageLabel: {
    fontSize: 11,
    color: '#7dd3fc',
    textTransform: 'uppercase',
    fontWeight: 600,
    marginBottom: 4,
  },
  averageValue: {
    fontSize: 16,
    fontWeight: 700,
    color: '#f1f5f9',
  },
};
