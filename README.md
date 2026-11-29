# 🎓 CodeAlpha Internship Tasks

This repository contains Java + React full-stack projects built during the CodeAlpha internship.

---

## Task 1 — Student Grade Tracker

> 📂 Folder: `student grade/`

A full-stack **Student Grade Tracker** built with:
- ☕ **Java Spring Boot** backend (REST API, ArrayList-based data management)
- ⚛️ **React + TypeScript (TSX)** frontend (GUI-based, Vite 4)

### Features
- ➕ Add, edit, and delete student records
- 📊 Calculates **average**, **highest**, and **lowest** scores automatically
- 🗂️ Uses Java **ArrayList** to store and manage data
- 🏆 Ranked leaderboard with 🥇🥈🥉 medal icons
- 📈 Grade distribution chart (A/B/C/D/F)
- 🔍 Search by student name or subject
- 🎨 Dark-themed, fully responsive GUI

### Project Structure
```
├── backend/                  # Java Spring Boot REST API
│   ├── src/main/java/com/studentgrade/
│   │   ├── Student.java              # Model (with letter grade)
│   │   ├── StudentService.java       # ArrayList logic + stats
│   │   ├── StudentController.java    # REST endpoints
│   │   └── SummaryReport.java        # Summary DTO
│   └── pom.xml
│
├── frontend/                 # React + TypeScript (Vite)
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api.ts
│   │   ├── types.ts
│   │   └── components/
│   │       ├── StudentForm.tsx
│   │       ├── StudentTable.tsx
│   │       └── SummaryPanel.tsx
│   └── package.json
│
└── start.sh                  # One-command launcher
```

### API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/students` | Get all students |
| POST | `/api/students` | Add a student |
| PUT | `/api/students/{id}` | Update a student |
| DELETE | `/api/students/{id}` | Delete a student |
| GET | `/api/students/summary` | Summary report |

### How to Run
```bash
bash start.sh
# Backend: http://localhost:9090
# Frontend: http://localhost:5173
```

### Tech Stack
| Layer | Technology |
|-------|-----------|
| Backend | Java 17+, Spring Boot 3.2, Maven |
| Data | Java ArrayList (in-memory) |
| Frontend | React 18, TypeScript, Vite 4 |
| Styling | Inline CSS-in-JS (dark theme) |
| API | RESTful JSON over HTTP |

---

## Task 2 — Hotel Reservation System (Aurelia Grand)

A Hotel Reservation System built with **React + TypeScript (`.tsx`)**, **Object-Oriented Programming (OOP)**, and **Database + File I/O persistence**.

### Features
- **Search, Book & Manage Rooms**: Filter by check-in/check-out date, guest capacity, budget, keyword, and room category
- **Room Categorization (OOP Inheritance)**: Abstract `Room` base class extended by `StandardRoom`, `DeluxeRoom`, and `SuiteRoom`
- **Make & Cancel Reservations**: Two-step reservation workflow, date-overlap validation, policy-based refund calculation
- **Payment Simulation**: Card, UPI, and NetBanking with transaction IDs, auth codes, printable invoices
