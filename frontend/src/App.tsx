import React, { useState, useEffect, useCallback } from 'react';
import { Student, SummaryReport } from './types';
import { fetchStudents, deleteStudent, fetchSummary } from './api';
import StudentForm from './components/StudentForm';
import StudentTable from './components/StudentTable';
import SummaryPanel from './components/SummaryPanel';

type Tab = 'students' | 'summary';

const App: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [summary, setSummary] = useState<SummaryReport>({
    average: 0, highest: 0, lowest: 0, totalStudents: 0,
    gradeDistribution: { A: 0, B: 0, C: 0, D: 0, F: 0 },
    topStudentName: '', topStudentGrade: 0,
  });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('students');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [backendDown, setBackendDown] = useState(false);
  const [search, setSearch] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([fetchStudents(), fetchSummary()]);
      setStudents(s);
      setSummary(r);
      setBackendDown(false);
    } catch {
      setBackendDown(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this student?')) return;
    await deleteStudent(id);
    loadAll();
  };

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={styles.root}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logoRow}>
            <span style={styles.logoIcon}>🎓</span>
            <div>
              <h1 style={styles.logoTitle}>Student Grade Tracker</h1>
              <p style={styles.logoSub}>Java + Spring Boot · React + TypeScript</p>
            </div>
          </div>
          <div style={styles.headerStats}>
            <div style={styles.headerStat}>
              <span style={styles.headerStatVal}>{students.length}</span>
              <span style={styles.headerStatLbl}>Students</span>
            </div>
            <div style={styles.headerStat}>
              <span style={styles.headerStatVal}>{summary.average || '—'}%</span>
              <span style={styles.headerStatLbl}>Avg</span>
            </div>
          </div>
        </div>
      </header>

      {/* Backend warning */}
      {backendDown && (
        <div style={styles.backendBanner}>
          ⚠️ <strong>Java backend not reachable.</strong> Start it with:{' '}
          <code style={styles.code}>cd backend && mvn spring-boot:run</code>
        </div>
      )}

      <main style={styles.main}>
        {/* Tabs */}
        <div style={styles.tabs}>
          {(['students', 'summary'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{ ...styles.tab, ...(tab === t ? styles.tabActive : {}) }}
            >
              {t === 'students' ? '👨‍🎓 Students' : '📊 Summary Report'}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={styles.loadingCenter}>
            <div style={styles.spinner} />
            <p style={{ color: '#64748b', marginTop: 16 }}>Connecting to Java backend…</p>
          </div>
        ) : (
          <div style={styles.layout}>
            {/* Left column */}
            <div style={styles.leftCol}>
              <StudentForm
                onSuccess={loadAll}
                editingStudent={editingStudent}
                onCancelEdit={() => setEditingStudent(null)}
              />

              {tab === 'summary' && (
                <SummaryPanel report={summary} />
              )}
            </div>

            {/* Right column */}
            <div style={styles.rightCol}>
              {tab === 'students' && (
                <div style={styles.card}>
                  <div style={styles.tableHeader}>
                    <h2 style={styles.cardTitle}>
                      👨‍🎓 All Students
                      <span style={styles.countBadge}>{students.length}</span>
                    </h2>
                    <input
                      style={styles.search}
                      placeholder="🔍 Search name or subject…"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                  <StudentTable
                    students={filtered}
                    onEdit={s => { setEditingStudent(s); setTab('students'); }}
                    onDelete={handleDelete}
                  />
                </div>
              )}

              {tab === 'summary' && (
                <div style={styles.card}>
                  <h2 style={styles.cardTitle}>🏆 Leaderboard</h2>
                  <StudentTable
                    students={students}
                    onEdit={s => { setEditingStudent(s); setTab('students'); }}
                    onDelete={handleDelete}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer style={styles.footer}>
        <p>Student Grade Tracker · Java Spring Boot Backend + React TSX Frontend · ArrayList-based data management</p>
      </footer>
    </div>
  );
};

export default App;

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    background: '#0f172a',
  },
  header: {
    background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
    borderBottom: '1px solid #334155',
    padding: '20px 32px',
  },
  headerInner: {
    maxWidth: 1300,
    margin: '0 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
  },
  logoIcon: { fontSize: 42 },
  logoTitle: {
    fontSize: 26,
    fontWeight: 800,
    color: '#f1f5f9',
    background: 'linear-gradient(90deg, #818cf8, #c084fc)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  logoSub: { fontSize: 12, color: '#475569', marginTop: 2 },
  headerStats: { display: 'flex', gap: 24 },
  headerStat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  headerStatVal: { fontSize: 28, fontWeight: 800, color: '#f1f5f9' },
  headerStatLbl: { fontSize: 11, color: '#64748b', textTransform: 'uppercase' },
  backendBanner: {
    background: '#451a03',
    border: '1px solid #f97316',
    color: '#fed7aa',
    padding: '12px 32px',
    fontSize: 14,
  },
  code: {
    background: '#1c1917',
    padding: '2px 8px',
    borderRadius: 4,
    fontFamily: 'monospace',
    color: '#fb923c',
  },
  main: {
    flex: 1,
    padding: '28px 32px',
    maxWidth: 1300,
    margin: '0 auto',
    width: '100%',
  },
  tabs: {
    display: 'flex',
    gap: 8,
    marginBottom: 24,
  },
  tab: {
    padding: '10px 24px',
    borderRadius: 10,
    border: '1px solid #334155',
    background: 'transparent',
    color: '#64748b',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  tabActive: {
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    color: '#fff',
    border: '1px solid transparent',
  },
  loadingCenter: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 300,
  },
  spinner: {
    width: 48,
    height: 48,
    border: '4px solid #334155',
    borderTopColor: '#6366f1',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: '340px 1fr',
    gap: 24,
    alignItems: 'start',
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  rightCol: {},
  card: {
    background: '#1e293b',
    borderRadius: 16,
    padding: 28,
    border: '1px solid #334155',
  },
  tableHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: '#f1f5f9',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  countBadge: {
    background: '#6366f1',
    color: '#fff',
    borderRadius: 20,
    padding: '2px 10px',
    fontSize: 13,
    fontWeight: 700,
  },
  search: {
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: 8,
    padding: '8px 14px',
    color: '#f1f5f9',
    fontSize: 14,
    outline: 'none',
    minWidth: 220,
  },
  footer: {
    textAlign: 'center',
    padding: '16px 32px',
    color: '#334155',
    fontSize: 12,
    borderTop: '1px solid #1e293b',
  },
};
