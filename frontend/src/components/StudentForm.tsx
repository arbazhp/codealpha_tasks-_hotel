import React, { useState, useEffect } from 'react';
import { Student, FormData } from '../types';
import { addStudent, updateStudent } from '../api';

interface StudentFormProps {
  onSuccess: () => void;
  editingStudent: Student | null;
  onCancelEdit: () => void;
}

const SUBJECTS = [
  'Mathematics', 'Physics', 'Chemistry', 'Biology',
  'English', 'History', 'Geography', 'Computer Science',
  'Economics', 'Art', 'Music', 'Physical Education'
];

const StudentForm: React.FC<StudentFormProps> = ({ onSuccess, editingStudent, onCancelEdit }) => {
  const [form, setForm] = useState<FormData>({ name: '', subject: '', grade: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingStudent) {
      setForm({
        name: editingStudent.name,
        subject: editingStudent.subject,
        grade: String(editingStudent.grade),
      });
    } else {
      setForm({ name: '', subject: '', grade: '' });
    }
    setError('');
  }, [editingStudent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) { setError('Student name is required.'); return; }
    if (!form.subject.trim()) { setError('Subject is required.'); return; }
    const gradeNum = parseFloat(form.grade);
    if (isNaN(gradeNum) || gradeNum < 0 || gradeNum > 100) {
      setError('Grade must be a number between 0 and 100.'); return;
    }

    setLoading(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, form);
      } else {
        await addStudent(form);
      }
      setForm({ name: '', subject: '', grade: '' });
      onSuccess();
    } catch (err) {
      setError('Failed to save. Is the Java backend running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.card}>
      <h2 style={styles.cardTitle}>
        {editingStudent ? '✏️ Edit Student' : '➕ Add Student'}
      </h2>

      {error && (
        <div style={styles.errorBanner}>
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.fieldGroup}>
          <label style={styles.label}>Student Name</label>
          <input
            style={styles.input}
            type="text"
            placeholder="e.g. Alice Johnson"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          />
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Subject</label>
          <select
            style={styles.select}
            value={form.subject}
            onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
          >
            <option value="">— Select Subject —</option>
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Grade (0 – 100)</label>
          <input
            style={styles.input}
            type="number"
            min={0}
            max={100}
            step={0.1}
            placeholder="e.g. 87.5"
            value={form.grade}
            onChange={e => setForm(f => ({ ...f, grade: e.target.value }))}
          />
        </div>

        <div style={styles.buttonRow}>
          <button type="submit" disabled={loading} style={styles.btnPrimary}>
            {loading ? '⏳ Saving…' : editingStudent ? '💾 Update' : '✅ Add Student'}
          </button>
          {editingStudent && (
            <button type="button" onClick={onCancelEdit} style={styles.btnSecondary}>
              ✕ Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default StudentForm;

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#1e293b',
    borderRadius: 16,
    padding: 28,
    border: '1px solid #334155',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: '#f1f5f9',
    marginBottom: 20,
  },
  errorBanner: {
    background: '#7f1d1d',
    border: '1px solid #ef4444',
    borderRadius: 8,
    padding: '10px 14px',
    color: '#fca5a5',
    marginBottom: 16,
    fontSize: 14,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  input: {
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: 8,
    padding: '10px 14px',
    color: '#f1f5f9',
    fontSize: 15,
    outline: 'none',
  },
  select: {
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: 8,
    padding: '10px 14px',
    color: '#f1f5f9',
    fontSize: 15,
    outline: 'none',
    cursor: 'pointer',
  },
  buttonRow: {
    display: 'flex',
    gap: 10,
    marginTop: 4,
  },
  btnPrimary: {
    flex: 1,
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    padding: '12px 20px',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
  },
  btnSecondary: {
    background: '#334155',
    color: '#94a3b8',
    border: 'none',
    borderRadius: 8,
    padding: '12px 20px',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
  },
};
