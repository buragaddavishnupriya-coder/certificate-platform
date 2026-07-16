export const DEPARTMENTS = {
  "54": "AI and DS",
  "12": "IT",
  "42": "AI ML",
  "60": "IOT",
  "04": "ECE",
  "02": "EEE",
  "05": "CSE",
  "03": "Mechanical",
  "01": "Civil",
};

export type Role = "STUDENT" | "TEACHER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  role: Role;
  rollNumber?: string;
  branchId?: string; 
  email?: string;
  username?: string;
  password?: string; // only for mock auth
}

export interface Certificate {
  id: string;
  ownerId: string;
  title: string;
  date: string;
  issuedBy: string;
  fileUrl?: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export const mockUsers: User[] = [
  { id: "admin-1", name: "Super Admin", role: "ADMIN", username: "admin", password: "password123" },
  { id: "teacher-54", name: "Prof. Alan (AI & DS)", role: "TEACHER", branchId: "54", email: "alan@college.edu", password: "password123" },
  { id: "teacher-05", name: "Prof. Sarah (CSE)", role: "TEACHER", branchId: "05", email: "sarah@college.edu", password: "password123" },
  // Students
  { id: "student-1", name: "Alice", role: "STUDENT", rollNumber: "23481A5426", branchId: "54", password: "password123" },
  { id: "student-2", name: "Bob", role: "STUDENT", rollNumber: "24481A54A0", branchId: "54", password: "password123" },
  { id: "student-3", name: "Charlie", role: "STUDENT", rollNumber: "23481A0599", branchId: "05", password: "password123" },
];

export const mockCertificates: Certificate[] = [
  { id: "cert-1", ownerId: "student-1", title: "AWS Cloud Practitioner", date: "2025-06-15", issuedBy: "Amazon" },
  { id: "cert-2", ownerId: "student-1", title: "Machine Learning Specialization", date: "2025-08-20", issuedBy: "Coursera" },
  { id: "cert-3", ownerId: "student-2", title: "Python for Data Science", date: "2026-01-10", issuedBy: "IBM" },
  { id: "cert-4", ownerId: "student-3", title: "Full Stack Web Development", date: "2024-11-05", issuedBy: "Udemy" },
  { id: "cert-5", ownerId: "teacher-54", title: "Advanced Deep Learning", date: "2023-04-12", issuedBy: "Google" },
];
