import { Student, SummaryReport, FormData } from './types';

const BASE = '/api/students';

export async function fetchStudents(): Promise<Student[]> {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error('Failed to fetch students');
  return res.json();
}

export async function addStudent(data: FormData): Promise<Student> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: data.name, subject: data.subject, grade: parseFloat(data.grade) }),
  });
  if (!res.ok) throw new Error('Failed to add student');
  return res.json();
}

export async function updateStudent(id: number, data: FormData): Promise<Student> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: data.name, subject: data.subject, grade: parseFloat(data.grade) }),
  });
  if (!res.ok) throw new Error('Failed to update student');
  return res.json();
}

export async function deleteStudent(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete student');
}

export async function fetchSummary(): Promise<SummaryReport> {
  const res = await fetch(`${BASE}/summary`);
  if (!res.ok) throw new Error('Failed to fetch summary');
  return res.json();
}
