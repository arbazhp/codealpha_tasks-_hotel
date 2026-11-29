# 🎓 Student Grade Tracker

A full-stack **Student Grade Tracker** built with:
- ☕ **Java Spring Boot** backend (REST API, ArrayList-based data management)
- ⚛️ **React + TypeScript (TSX)** frontend (GUI-based, Vite)

---

## Features

- ➕ Add, edit, and delete student records
- 📊 Calculates **average**, **highest**, and **lowest** scores automatically
- 🗂️ Uses Java **ArrayList** to store and manage data
- 🏆 Ranked leaderboard with medal icons
- 📈 Grade distribution chart (A/B/C/D/F)
- 🔍 Search by student name or subject
- 🎨 Dark-themed, fully responsive GUI

---

## Project Structure

```
student grade/
├── backend/                  # Java Spring Boot REST API
│   ├── src/main/java/com/studentgrade/
│   │   ├── Student.java              # Model (with letter grade)
│   │   ├── StudentService.java       # ArrayList logic + stats
│   │   ├── StudentController.java    # REST endpoints
│   │   └── SummaryReport.java        # Summary DTO
│   ├── src/main/resources/
│   │   └── application.properties
│   └── pom.xml
│
├── frontend/                 # React + TypeScript (Vite)
│   ├── src/
│   │   ├── App.tsx                   # Main layout & routing
│   │   ├── api.ts                    # HTTP client (fetch)
│   │   ├── types.ts                  # TypeScript interfaces
│   │   └── components/
│   │       ├── StudentForm.tsx        # Add/Edit form
│   │       ├── StudentTable.tsx       # Ranked table with bars
│   │       └── SummaryPanel.tsx       # Stats + distribution
│   ├── vite.config.ts
│   └── package.json
│
└── start.sh                  # One-command launcher
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/students` | Get all students |
| POST | `/api/students` | Add a student |
| PUT | `/api/students/{id}` | Update a student |
| DELETE | `/api/students/{id}` | Delete a student |
| GET | `/api/students/summary` | Get summary report |

---

## How to Run

### Prerequisites
- Java 17+ (`java -version`)
- Maven (`mvn -version`)
- Node.js + npm

### Start Everything
```bash
bash start.sh
```

Or manually:

**Backend:**
```bash
cd backend
mvn spring-boot:run
# Runs on http://localhost:9090
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
# Opens on http://localhost:5173
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Java 17, Spring Boot 3.2, Maven |
| Data | Java ArrayList (in-memory) |
| Frontend | React 18, TypeScript, Vite 4 |
| Styling | Inline CSS-in-JS (dark theme) |
| API | RESTful JSON over HTTP |
