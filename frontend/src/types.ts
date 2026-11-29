export interface Student {
  id: number;
  name: string;
  subject: string;
  grade: number;
  letterGrade: string;
}

export interface SummaryReport {
  average: number;
  highest: number;
  lowest: number;
  totalStudents: number;
  gradeDistribution: Record<string, number>;
  topStudentName: string;
  topStudentGrade: number;
}

export type FormData = {
  name: string;
  subject: string;
  grade: string;
};
