# Class-Connect

A full-stack student–teacher–institution portal for managing academic records, student enrollment, attendance, timetables, assignments, course materials, grades, and announcements.

## Features ✨

- **Role-Based Authentication (`login.html` & `server.js`)**:
  - Three roles: **Student**, **Teacher / Faculty**, and **School / College Admin**
  - Password hashing (`crypto.scryptSync`) and bearer-token sessions backed by SQLite
  - Password reset and account-level password updates

- **School / College Admin Portal (`admin.html`)**:
  - Enroll, edit, and remove **Student** and **Teacher** accounts
  - Create and manage **Courses & Syllabi**
  - Export full institution data to JSON or reset demo records

- **Interactive Dashboard (`home.html`)**:
  - Role-specific KPI cards (attendance rate, pending/ungraded assignments, CGPA, unread announcements)
  - Upcoming deadlines / recent submissions and latest announcements
  - **Class Q&A / Doubts** board where students ask questions and instructors reply

- **Attendance Management (`attendance.html`)**:
  - Filter records by student (staff), course, and status (`Present`, `Late`, `Absent`)
  - Per-course attendance breakdown chart and CSV export
  - Teacher/Admin modal to record, toggle, or delete attendance entries

- **Timetable (`timetable.html`)**:
  - Switch between **Weekly**, **Daily**, and **List** views
  - Week-to-week navigation with exam-week detection and CSV export
  - Teacher/Admin controls to add or remove class slots

- **Assignment Tracking (`assignments.html`)**:
  - Filter by status (`All`, `Pending`, `Submitted`), course, or search query, and sort by due date/course/status
  - Student file & note submissions persisted per student
  - Teacher/Admin assignment publishing, grading, and feedback modal

- **Gradebook & Transcript (`marks.html`)**:
  - Live CGPA, semester GPA, degree credit progress bar, and grade distribution breakdown
  - Semester switcher and CSV transcript export
  - Teacher/Admin grade entry and editing per student

- **Courses & Materials (`course.html`)**:
  - Course filter, search, weekly syllabus viewer, and downloadable syllabus/material files
  - Teacher/Admin material publishing and management

- **Announcements & Notifications (`announcements.html`)**:
  - Course filter, search, and important-only filter
  - Unread indicator synced with the header notification bell
  - Teacher/Admin announcement publishing and deletion

- **Profile Management (`profile.html`)**:
  - Dynamic profile view per logged-in user with working **Edit Profile** and **Change Password** modals

## Technologies Used 💻

- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Boxicons, responsive mobile drawer layout
- **Backend**: Node.js (`v24+`) built-in `http`, `crypto`, and `node:sqlite` (`DatabaseSync` with `classconnect.db`) — no external npm packages required
- **Offline Fallback**: Falls back to browser `localStorage` if opened directly without the server

## Project Structure 📂

```text
Class-Connect/
├── server.js                  # Node.js HTTP server + SQLite database & REST APIs
├── app.js                     # Shared client store, API client, auth & navigation shell
├── style.css                  # Shared responsive styles, modals, toasts & sidebar
├── index.html                 # Entry redirect (home.html or login.html)
├── login.html                 # Student / Teacher / Admin login & password reset
├── home.html                  # Dashboard & Class Q&A board
├── admin.html                 # School / College Admin management portal
├── profile.html               # User profile & account security settings
├── attendance.html            # Attendance tracker, course breakdown & CSV export
├── timetable.html             # Weekly / Daily / List schedule & exam notices
├── assignments.html           # Assignment submission, grading & feedback
├── marks.html                 # Semester marks, CGPA & transcript export
├── course.html                # Syllabi & downloadable course materials
├── announcements.html         # Announcements feed & notification sync
├── IMG_20250320_153202_120.webp
└── README.md
```

## Getting Started 🚀

1. Make sure **Node.js v22.5+ / v24+** (with `node:sqlite` support) is installed.
2. Start the server from the project root:
   ```bash
   node server.js
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Accounts

| Role | User ID | Password |
| :--- | :--- | :--- |
| **School / College Admin** | `ADMIN01` | `admin123` |
| **Teacher** | `TCH101` | `teacher123` |
| **Student** | `CS2021001` (or `CS2021002`) | `student123` |

## Screenshots 📷

Login Page

Student Login
![image](https://github.com/user-attachments/assets/900654d5-c249-4bd3-9fba-6c3431b17fa2)

Teacher Login
![image](https://github.com/user-attachments/assets/c26626b1-ee04-4f32-a6a0-b3c2e5717fee)

Dashboard
![image](https://github.com/user-attachments/assets/be18c366-4c52-476b-9b79-0c2ef76ee8a5)

Attendance
![image](https://github.com/user-attachments/assets/3f2a1d3f-3c35-4094-a861-aac20108013e)
