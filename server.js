const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const DB_PATH = path.join(ROOT_DIR, 'classconnect.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt, keyHex] = storedHash.split(':');
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
}

function percentageToGrade(pct) {
    if (pct >= 92) return 'A';
    if (pct >= 89) return 'A-';
    if (pct >= 85) return 'B+';
    if (pct >= 80) return 'B';
    if (pct >= 75) return 'C+';
    if (pct >= 70) return 'C';
    if (pct >= 60) return 'D';
    return 'F';
}

function initSchema() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            role TEXT NOT NULL CHECK(role IN ('student', 'teacher', 'admin')),
            password_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            subtitle TEXT NOT NULL DEFAULT '',
            avatar TEXT NOT NULL DEFAULT 'IMG_20250320_153202_120.webp',
            email TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL DEFAULT '',
            dob TEXT NOT NULL DEFAULT '',
            address TEXT NOT NULL DEFAULT '',
            department TEXT NOT NULL DEFAULT 'Computer Science',
            advisor TEXT NOT NULL DEFAULT '',
            emergency_name TEXT NOT NULL DEFAULT '',
            emergency_relation TEXT NOT NULL DEFAULT '',
            emergency_phone TEXT NOT NULL DEFAULT '',
            last_login TEXT NOT NULL DEFAULT 'Never',
            password_updated TEXT NOT NULL DEFAULT 'Recently'
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            role TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS courses (
            code TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE,
            instructor TEXT NOT NULL,
            credits INTEGER NOT NULL DEFAULT 3,
            syllabus_json TEXT NOT NULL DEFAULT '[]'
        );

        CREATE TABLE IF NOT EXISTS materials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            course TEXT NOT NULL,
            title TEXT NOT NULL,
            type TEXT NOT NULL,
            posted TEXT NOT NULL,
            size TEXT NOT NULL,
            summary TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            date TEXT NOT NULL,
            course TEXT NOT NULL,
            topic TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('Present', 'Late', 'Absent')),
            recorded_by TEXT NOT NULL,
            FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS timetable (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day TEXT NOT NULL,
            time TEXT NOT NULL,
            course TEXT NOT NULL,
            room TEXT NOT NULL,
            instructor TEXT NOT NULL,
            type TEXT NOT NULL CHECK(type IN ('lecture', 'lab', 'tutorial'))
        );

        CREATE TABLE IF NOT EXISTS assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            course TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            due_date TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            assignment_id INTEGER NOT NULL,
            student_id TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'submitted',
            submission_date TEXT NOT NULL,
            submitted_file TEXT NOT NULL,
            submitted_notes TEXT NOT NULL DEFAULT '',
            grade TEXT NOT NULL DEFAULT '',
            feedback TEXT NOT NULL DEFAULT '',
            UNIQUE(assignment_id, student_id),
            FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
            FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS marks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            semester TEXT NOT NULL,
            course TEXT NOT NULL,
            code TEXT NOT NULL,
            credits INTEGER NOT NULL DEFAULT 3,
            grade TEXT NOT NULL,
            percentage INTEGER NOT NULL,
            UNIQUE(student_id, semester, code),
            FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS announcements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            date TEXT NOT NULL,
            course TEXT NOT NULL,
            content TEXT NOT NULL,
            important INTEGER NOT NULL DEFAULT 0,
            author TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS announcement_reads (
            announcement_id INTEGER NOT NULL,
            user_id TEXT NOT NULL,
            PRIMARY KEY (announcement_id, user_id),
            FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS doubts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            course TEXT NOT NULL,
            student_id TEXT NOT NULL,
            question TEXT NOT NULL,
            answer TEXT NOT NULL DEFAULT '',
            answered_by TEXT NOT NULL DEFAULT '',
            date TEXT NOT NULL
        );
    `);
}

function seedDatabase(forceReset = false) {
    if (forceReset) {
        db.exec(`
            DELETE FROM sessions;
            DELETE FROM announcement_reads;
            DELETE FROM announcements;
            DELETE FROM doubts;
            DELETE FROM marks;
            DELETE FROM submissions;
            DELETE FROM assignments;
            DELETE FROM timetable;
            DELETE FROM attendance;
            DELETE FROM materials;
            DELETE FROM courses;
            DELETE FROM users;
        `);
    }

    const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
    if (userCount > 0) return;

    const insertUser = db.prepare(`
        INSERT INTO users (id, role, password_hash, name, subtitle, avatar, email, phone, dob, address, department, advisor, emergency_name, emergency_relation, emergency_phone, last_login, password_updated)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run('ADMIN01', 'admin', hashPassword('admin123'), 'College Registrar Office', 'Institution Administrator • Academic Affairs', 'IMG_20250320_153202_120.webp', 'registrar@university.edu', '+1 800 555 0199', '1990-01-01', 'Administration Building, Suite 100', 'Administration', 'Board of Academics', 'IT Helpdesk', 'Support', '+1 800 555 0100', 'Today', 'Recently');
    insertUser.run('TCH101', 'teacher', hashPassword('teacher123'), 'Dr. Sumit Sharma', 'Associate Professor • Computer Science', 'IMG_20250320_153202_120.webp', 'sumit.sharma@university.edu', '+1 555 234 5678', '1984-06-14', 'Faculty Block B, Room 304', 'Computer Science', 'Department Chair: Prof. R. Verma', 'Meera Sharma', 'Spouse', '+1 555 987 6543', 'Today, 09:15 AM', '1 month ago');
    insertUser.run('CS2021001', 'student', hashPassword('student123'), 'Jaipal Prakash', 'Computer Science Major • Batch 2021', 'IMG_20250320_153202_120.webp', 'jaipal.prakash@university.edu', '+1 234 567 890', '2000-01-01', '123 University Ave, Campus City', 'Computer Science', 'Dr. Sumit Sharma', 'Archana Kumari', 'Mother', '+1 987 654 321', 'Today, 10:30 AM', '3 months ago');
    insertUser.run('CS2021002', 'student', hashPassword('student123'), 'Aarav Mehta', 'Computer Science Major • Batch 2021', 'IMG_20250320_153202_120.webp', 'aarav.mehta@university.edu', '+1 234 567 899', '2001-04-19', '45 Campus Dorms, North Wing', 'Computer Science', 'Dr. Sumit Sharma', 'Rakesh Mehta', 'Father', '+1 987 654 399', 'Yesterday', '2 months ago');

    const insertCourse = db.prepare('INSERT INTO courses (code, name, instructor, credits, syllabus_json) VALUES (?, ?, ?, ?, ?)');
    const courses = [
        ['CS201', 'Data Structures', 'Dr. Smith', 4, ['Week 1-2: Arrays, Linked Lists, Stacks & Queues', 'Week 3-5: Trees, BST, AVL & Heaps', 'Week 6-8: Graphs, BFS/DFS, Shortest Paths', 'Week 9-10: Hashing & Balanced Search Structures']],
        ['CS202', 'Algorithms', 'Dr. Williams', 4, ['Week 1-2: Asymptotic Analysis & Recurrences', 'Week 3-4: Divide & Conquer, Sorting', 'Week 5-7: Greedy Algorithms & Dynamic Programming', 'Week 8-10: Network Flow & NP-Completeness']],
        ['CS215', 'Web Programming', 'Prof. Johnson', 3, ['Week 1-3: Semantic HTML5, Modern CSS & Responsive Grid', 'Week 4-6: DOM, Async JS & Fetch APIs', 'Week 7-10: REST Services, Auth & State Persistence']],
        ['CS220', 'Database Systems', 'Dr. Lee', 3, ['Week 1-3: ER Modeling & Relational Algebra', 'Week 4-6: SQL Queries, Joins & Indexing', 'Week 7-10: Normalization, ACID & Concurrency']],
        ['CS230', 'Operating Systems', 'Dr. Brown', 3, ['Week 1-3: Processes, Threads & CPU Scheduling', 'Week 4-6: Synchronization, Deadlocks & Semaphores', 'Week 7-10: Virtual Memory, Paging & File Systems']],
        ['CS240', 'Software Engineering', 'Dr. Garcia', 3, ['Week 1-3: SDLC, Agile & Requirements Engineering', 'Week 4-6: UML Modeling & Design Patterns', 'Week 7-10: Testing, CI/CD & Maintenance']]
    ];
    courses.forEach(c => insertCourse.run(c[0], c[1], c[2], c[3], JSON.stringify(c[4])));

    const insertMat = db.prepare('INSERT INTO materials (course, title, type, posted, size, summary) VALUES (?, ?, ?, ?, ?, ?)');
    [
        ['Data Structures', 'Lecture 1: Introduction & Arrays', 'PDF', '2025-01-15', '2.4 MB', 'Overview of abstract data types, memory layout of arrays, and Big-O basics.'],
        ['Data Structures', 'Week 2 Slides: Trees & Traversals', 'PPT', '2025-01-22', '4.8 MB', 'Binary trees, pre/in/post-order traversal implementations and recursion.'],
        ['Algorithms', 'Sorting Complexity Notes', 'PDF', '2025-01-18', '1.9 MB', 'MergeSort, QuickSort, HeapSort comparisons and lower-bound proof.'],
        ['Database Systems', 'ER Modeling & Normalization Guide', 'PDF', '2025-01-20', '3.1 MB', 'Converting ER diagrams to 3NF/BCNF relational schemas.'],
        ['Operating Systems', 'CPU Scheduling Lab Manual', 'DOCX', '2025-01-25', '1.2 MB', 'Lab starter guide for FCFS, SJF, and Round-Robin simulation.'],
        ['Software Engineering', 'SRS Template & UML Checklist', 'PDF', '2025-01-28', '2.0 MB', 'IEEE-830 requirements template and use-case diagram examples.']
    ].forEach(m => insertMat.run(...m));

    const insertAtt = db.prepare('INSERT INTO attendance (student_id, date, course, topic, status, recorded_by) VALUES (?, ?, ?, ?, ?, ?)');
    [
        ['CS2021001', '2025-05-15', 'Data Structures', 'Lecture - Trees', 'Present', 'Dr. Smith'],
        ['CS2021001', '2025-05-12', 'Algorithms', 'Lab - Sorting', 'Present', 'Dr. Williams'],
        ['CS2021001', '2025-05-10', 'Database Systems', 'Lecture - Normalization', 'Late', 'Dr. Lee'],
        ['CS2021001', '2025-05-08', 'Operating Systems', 'Lecture - Memory', 'Absent', 'Dr. Brown'],
        ['CS2021001', '2025-05-06', 'Web Programming', 'Lab - Responsive UI', 'Present', 'Prof. Johnson'],
        ['CS2021001', '2025-05-04', 'Software Engineering', 'Lecture - UML', 'Present', 'Dr. Garcia'],
        ['CS2021001', '2025-05-02', 'Data Structures', 'Lab - BST Operations', 'Present', 'Dr. Smith'],
        ['CS2021001', '2025-04-28', 'Algorithms', 'Lecture - Dynamic Programming', 'Present', 'Dr. Williams'],
        ['CS2021001', '2025-04-25', 'Database Systems', 'Lab - SQL Joins', 'Present', 'Dr. Lee'],
        ['CS2021001', '2025-04-22', 'Operating Systems', 'Lab - Threads', 'Late', 'Dr. Brown'],
        ['CS2021002', '2025-05-15', 'Data Structures', 'Lecture - Trees', 'Present', 'Dr. Smith'],
        ['CS2021002', '2025-05-12', 'Algorithms', 'Lab - Sorting', 'Absent', 'Dr. Williams']
    ].forEach(a => insertAtt.run(...a));

    const insertTT = db.prepare('INSERT INTO timetable (day, time, course, room, instructor, type) VALUES (?, ?, ?, ?, ?, ?)');
    [
        ['Monday', '08:00 - 09:30', 'Data Structures', 'Lecture Hall A', 'Dr. Smith', 'lecture'],
        ['Tuesday', '08:00 - 09:30', 'Web Programming', 'Lecture Hall C', 'Prof. Johnson', 'lecture'],
        ['Wednesday', '08:00 - 09:30', 'Algorithms', 'Lecture Hall B', 'Dr. Williams', 'lecture'],
        ['Friday', '08:00 - 09:30', 'Data Structures', 'Lecture Hall A', 'Dr. Smith', 'lecture'],
        ['Tuesday', '09:30 - 11:00', 'Database Systems', 'Lecture Hall D', 'Dr. Lee', 'lecture'],
        ['Thursday', '09:30 - 11:00', 'Operating Systems', 'Lecture Hall E', 'Dr. Brown', 'lecture'],
        ['Saturday', '09:30 - 11:00', 'Algorithms Tutorial', 'Room 205', 'TA: Alex', 'tutorial'],
        ['Monday', '11:00 - 12:30', 'Data Structures Lab', 'Computer Lab 1', 'TA: Sam', 'lab'],
        ['Wednesday', '11:00 - 12:30', 'Database Lab', 'Computer Lab 2', 'TA: Jamie', 'lab'],
        ['Friday', '11:00 - 12:30', 'Web Dev Lab', 'Computer Lab 3', 'TA: Taylor', 'lab'],
        ['Tuesday', '13:30 - 15:00', 'Software Engineering', 'Lecture Hall F', 'Dr. Garcia', 'lecture'],
        ['Thursday', '13:30 - 15:00', 'Web Programming', 'Lecture Hall C', 'Prof. Johnson', 'lecture'],
        ['Monday', '15:00 - 16:30', 'Operating Systems', 'Lecture Hall E', 'Dr. Brown', 'lecture'],
        ['Wednesday', '15:00 - 16:30', 'Software Engineering', 'Lecture Hall F', 'Dr. Garcia', 'lecture'],
        ['Friday', '15:00 - 16:30', 'Database Tutorial', 'Room 206', 'TA: Morgan', 'tutorial']
    ].forEach(t => insertTT.run(...t));

    const insertAssign = db.prepare('INSERT INTO assignments (course, title, description, due_date) VALUES (?, ?, ?, ?)');
    const a1 = insertAssign.run('Data Structures', 'Binary Search Tree Implementation', 'Implement a binary search tree with insert, delete, and search operations plus unit test cases.', '2026-12-18').lastInsertRowid;
    const a2 = insertAssign.run('Algorithms', 'Sorting Algorithms Analysis', 'Compare and contrast different sorting algorithms with time complexity analysis and benchmarks.', '2026-12-10').lastInsertRowid;
    insertAssign.run('Database Systems', 'ER Diagram Design', 'Design an ER diagram for a university database system including entities, relationships and attributes.', '2026-12-22');
    const a4 = insertAssign.run('Operating Systems', 'Process Scheduling Simulation', 'Implement a simulation of FCFS, SJF, and Round Robin scheduling and compare turnaround times.', '2026-12-05').lastInsertRowid;
    insertAssign.run('Web Programming', 'Responsive Student Dashboard', 'Build a responsive academic dashboard using CSS Grid, Flexbox, and semantic HTML5.', '2026-12-28');
    const a6 = insertAssign.run('Software Engineering', 'Requirements Specification', 'Create an SRS document for a library management system using UML diagrams.', '2026-12-02').lastInsertRowid;

    const insertSub = db.prepare('INSERT INTO submissions (assignment_id, student_id, status, submission_date, submitted_file, submitted_notes, grade, feedback) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    insertSub.run(a2, 'CS2021001', 'submitted', '2026-12-09', 'sorting_analysis.pdf', 'Included benchmark charts.', '92/100', 'Good work! Could expand slightly on space complexity.');
    insertSub.run(a4, 'CS2021001', 'late', '2026-12-06', 'scheduling_simulation.zip', 'Added RR quantum tests.', '84/100', 'Submitted late. Clean simulation code; add Gantt charts next time.');
    insertSub.run(a6, 'CS2021001', 'submitted', '2026-12-01', 'requirements_spec.docx', '', '95/100', 'Excellent work! Very thorough requirements analysis.');
    insertSub.run(a1, 'CS2021002', 'submitted', '2026-12-11', 'bst_aarav.cpp', 'All unit tests pass.', '', '');

    const insertMark = db.prepare('INSERT INTO marks (student_id, semester, course, code, credits, grade, percentage) VALUES (?, ?, ?, ?, ?, ?, ?)');
    [
        ['CS2021001', 'Spring 2025', 'Data Structures', 'CS201', 4, 'A', 92],
        ['CS2021001', 'Spring 2025', 'Web Programming', 'CS215', 3, 'A-', 90],
        ['CS2021001', 'Spring 2025', 'Database Systems', 'CS220', 3, 'B+', 87],
        ['CS2021001', 'Spring 2025', 'Algorithms', 'CS202', 4, 'A', 94],
        ['CS2021001', 'Spring 2025', 'Operating Systems', 'CS230', 3, 'B', 83],
        ['CS2021001', 'Spring 2025', 'Software Engineering', 'CS240', 3, 'A-', 91],
        ['CS2021001', 'Fall 2024', 'Discrete Mathematics', 'CS150', 4, 'A', 93],
        ['CS2021001', 'Fall 2024', 'Computer Organization', 'CS160', 3, 'B+', 88],
        ['CS2021001', 'Fall 2024', 'Object-Oriented Programming', 'CS140', 4, 'A-', 90],
        ['CS2021001', 'Fall 2024', 'Linear Algebra', 'MA120', 3, 'B', 82],
        ['CS2021001', 'Spring 2024', 'Programming Fundamentals', 'CS101', 4, 'A', 95],
        ['CS2021001', 'Spring 2024', 'Digital Logic', 'CS110', 3, 'B+', 86],
        ['CS2021001', 'Spring 2024', 'Calculus II', 'MA102', 4, 'B+', 87],
        ['CS2021002', 'Spring 2025', 'Data Structures', 'CS201', 4, 'B+', 87],
        ['CS2021002', 'Spring 2025', 'Algorithms', 'CS202', 4, 'A-', 90]
    ].forEach(m => insertMark.run(...m));

    const insertAnn = db.prepare('INSERT INTO announcements (title, date, course, content, important, author) VALUES (?, ?, ?, ?, ?, ?)');
    insertAnn.run('Exam Schedule Update', '2026-12-10', 'All Courses', 'The final exam schedule has been updated. Please check the Timetable page for updated slots and rooms. Contact your instructor for any conflicts.', 1, 'College Registrar Office');
    insertAnn.run('Assignment Deadline Extended', '2026-12-08', 'Data Structures', 'The deadline for the Binary Search Tree Implementation assignment has been extended to December 18. Please include unit tests in your submission.', 0, 'Dr. Smith');
    const ann3 = insertAnn.run('Lab Session Rescheduled', '2026-12-05', 'Database Systems', 'Wednesday Database Lab will run in Computer Lab 2 with extra TA office hours for ER diagram review.', 0, 'Dr. Lee').lastInsertRowid;

    db.prepare('INSERT INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)').run(ann3, 'CS2021001');

    db.prepare('INSERT INTO doubts (course, student_id, question, answer, answered_by, date) VALUES (?, ?, ?, ?, ?, ?)').run(
        'Data Structures', 'CS2021001',
        'Should delete() in BST prefer in-order successor or predecessor?',
        'Either is acceptable as long as your test cases verify both two-child and leaf deletions.',
        'Dr. Sumit Sharma', '2026-12-09'
    );
}

initSchema();
seedDatabase(false);

function sendJson(res, status, payload) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', chunk => {
            data += chunk;
            if (data.length > 2 * 1024 * 1024) {
                reject(new Error('Request body too large'));
                req.destroy();
            }
        });
        req.on('end', () => {
            if (!data) return resolve({});
            try {
                resolve(JSON.parse(data));
            } catch {
                reject(new Error('Invalid JSON body'));
            }
        });
        req.on('error', reject);
    });
}

function formatUserRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        role: row.role,
        name: row.name,
        subtitle: row.subtitle,
        avatar: row.avatar,
        email: row.email,
        phone: row.phone,
        dob: row.dob,
        address: row.address,
        department: row.department,
        advisor: row.advisor,
        emergencyName: row.emergency_name,
        emergencyRelation: row.emergency_relation,
        emergencyPhone: row.emergency_phone,
        lastLogin: row.last_login,
        passwordUpdated: row.password_updated
    };
}

function getAuthSession(req) {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return null;
    const row = db.prepare('SELECT s.token, s.user_id, s.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?').get(token);
    return row || null;
}

function requireAuth(req, res, allowedRoles = null) {
    const session = getAuthSession(req);
    if (!session) {
        sendJson(res, 401, { error: 'Unauthorized. Please log in.' });
        return null;
    }
    if (allowedRoles && !allowedRoles.includes(session.role)) {
        sendJson(res, 403, { error: 'Forbidden for your role.' });
        return null;
    }
    return session;
}

function buildBootstrapPayload(session, selectedStudentId = null) {
    const currentUser = formatUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id));
    const isStaff = session.role === 'teacher' || session.role === 'admin';

    const students = db.prepare("SELECT * FROM users WHERE role = 'student' ORDER BY id").all().map(formatUserRow);
    const teachers = db.prepare("SELECT * FROM users WHERE role = 'teacher' ORDER BY id").all().map(formatUserRow);
    const admins = db.prepare("SELECT * FROM users WHERE role = 'admin' ORDER BY id").all().map(formatUserRow);

    const targetStudentId = session.role === 'student'
        ? session.user_id
        : (selectedStudentId && students.some(s => s.id === selectedStudentId) ? selectedStudentId : (students[0]?.id || 'CS2021001'));

    const courses = db.prepare('SELECT code, name, instructor, credits, syllabus_json FROM courses ORDER BY code').all().map(c => ({
        code: c.code,
        name: c.name,
        instructor: c.instructor,
        credits: c.credits,
        syllabus: JSON.parse(c.syllabus_json || '[]')
    }));

    const materials = db.prepare('SELECT * FROM materials ORDER BY id DESC').all();

    const attendance = isStaff
        ? db.prepare('SELECT id, student_id AS studentId, date, course, topic, status, recorded_by AS recordedBy FROM attendance ORDER BY date DESC, id DESC').all()
        : db.prepare('SELECT id, student_id AS studentId, date, course, topic, status, recorded_by AS recordedBy FROM attendance WHERE student_id = ? ORDER BY date DESC, id DESC').all(session.user_id);

    const timetable = db.prepare('SELECT * FROM timetable ORDER BY id').all();

    const rawAssignments = db.prepare('SELECT id, course, title, description, due_date AS dueDate FROM assignments ORDER BY id DESC').all();
    const allSubmissions = db.prepare('SELECT id, assignment_id AS assignmentId, student_id AS studentId, status, submission_date AS submissionDate, submitted_file AS submittedFile, submitted_notes AS submittedNotes, grade, feedback FROM submissions ORDER BY id DESC').all();

    const assignments = rawAssignments.map(a => {
        const sub = allSubmissions.find(s => s.assignmentId === a.id && s.studentId === targetStudentId);
        const subsForAssign = allSubmissions.filter(s => s.assignmentId === a.id);
        return {
            ...a,
            status: sub ? sub.status : 'pending',
            submitted: Boolean(sub),
            submissionId: sub ? sub.id : null,
            submissionDate: sub ? sub.submissionDate : '',
            submittedFile: sub ? sub.submittedFile : '',
            submittedNotes: sub ? sub.submittedNotes : '',
            grade: sub ? sub.grade : '',
            feedback: sub ? sub.feedback : '',
            submissions: isStaff ? subsForAssign : undefined
        };
    });

    const marksRows = db.prepare('SELECT id, student_id AS studentId, semester, course, code, credits, grade, percentage FROM marks WHERE student_id = ? ORDER BY id').all(targetStudentId);
    const marksBySemester = {};
    marksRows.forEach(m => {
        if (!marksBySemester[m.semester]) marksBySemester[m.semester] = [];
        marksBySemester[m.semester].push(m);
    });
    if (!Object.keys(marksBySemester).length) {
        marksBySemester['Spring 2025'] = [];
    }

    const readRows = db.prepare('SELECT announcement_id FROM announcement_reads WHERE user_id = ?').all(session.user_id);
    const readSet = new Set(readRows.map(r => r.announcement_id));
    const announcements = db.prepare('SELECT * FROM announcements ORDER BY date DESC, id DESC').all().map(a => ({
        id: a.id,
        title: a.title,
        date: a.date,
        course: a.course,
        content: a.content,
        important: Boolean(a.important),
        author: a.author,
        read: readSet.has(a.id)
    }));

    const doubts = db.prepare('SELECT id, course, student_id AS studentId, question, answer, answered_by AS answeredBy, date FROM doubts ORDER BY id DESC').all();

    return {
        profile: currentUser,
        targetStudentId,
        users: isStaff ? { students, teachers, admins: session.role === 'admin' ? admins : [] } : undefined,
        courses,
        materials,
        attendance,
        timetable,
        assignments,
        submissions: isStaff ? allSubmissions : undefined,
        marksBySemester,
        totalDegreeCredits: 162,
        priorCreditsCompleted: targetStudentId === 'CS2021001' ? 62 : 0,
        announcements,
        doubts
    };
}

async function handleApi(req, res, urlObj) {
    const pathname = urlObj.pathname;
    const method = req.method;

    if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, { ok: true, database: 'sqlite' });
    }

    if (pathname === '/api/login' && method === 'POST') {
        const body = await readBody(req);
        const userId = String(body.userId || '').trim();
        const role = String(body.role || '').trim();
        const password = String(body.password || '');

        if (!userId || !role || !password) {
            return sendJson(res, 400, { error: 'User ID, role, and password are required.' });
        }

        const user = db.prepare('SELECT * FROM users WHERE id = ? AND role = ?').get(userId, role);
        if (!user || !verifyPassword(password, user.password_hash)) {
            return sendJson(res, 401, { error: 'Invalid credentials or account not enrolled by the institution.' });
        }

        const nowLabel = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
        db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(nowLabel, user.id);

        const token = crypto.randomBytes(24).toString('hex');
        db.prepare('INSERT INTO sessions (token, user_id, role, created_at) VALUES (?, ?, ?, ?)').run(
            token, user.id, user.role, new Date().toISOString()
        );

        return sendJson(res, 200, { token, user: formatUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)) });
    }

    if (pathname === '/api/logout' && method === 'POST') {
        const session = getAuthSession(req);
        if (session) {
            db.prepare('DELETE FROM sessions WHERE token = ?').run(session.token);
        }
        return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/forgot-password' && method === 'POST') {
        const body = await readBody(req);
        const userId = String(body.userId || '').trim();
        const role = String(body.role || '').trim();
        const newPassword = String(body.newPassword || '');
        if (!userId || newPassword.length < 4) {
            return sendJson(res, 400, { error: 'Valid User ID and password (min 4 chars) required.' });
        }
        const user = db.prepare('SELECT id FROM users WHERE id = ? AND role = ?').get(userId, role);
        if (!user) {
            return sendJson(res, 404, { error: 'Account not found. Contact School/College Admin to enroll.' });
        }
        db.prepare('UPDATE users SET password_hash = ?, password_updated = ? WHERE id = ?').run(hashPassword(newPassword), 'Just now', userId);
        return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/bootstrap' && method === 'GET') {
        const session = requireAuth(req, res);
        if (!session) return;
        const studentId = urlObj.searchParams.get('studentId');
        return sendJson(res, 200, buildBootstrapPayload(session, studentId));
    }

    if (pathname === '/api/profile' && method === 'PUT') {
        const session = requireAuth(req, res);
        if (!session) return;
        const body = await readBody(req);
        db.prepare(`
            UPDATE users SET name = ?, subtitle = ?, email = ?, phone = ?, dob = ?, address = ?, emergency_name = ?, emergency_phone = ?
            WHERE id = ?
        `).run(
            String(body.name || '').trim(),
            String(body.subtitle || '').trim(),
            String(body.email || '').trim(),
            String(body.phone || '').trim(),
            String(body.dob || '').trim(),
            String(body.address || '').trim(),
            String(body.emergencyName || '').trim(),
            String(body.emergencyPhone || '').trim(),
            session.user_id
        );
        return sendJson(res, 200, { profile: formatUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id)) });
    }

    if (pathname === '/api/change-password' && method === 'POST') {
        const session = requireAuth(req, res);
        if (!session) return;
        const body = await readBody(req);
        const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(session.user_id);
        if (!verifyPassword(String(body.currentPassword || ''), user.password_hash)) {
            return sendJson(res, 400, { error: 'Current password is incorrect.' });
        }
        if (String(body.newPassword || '').length < 4) {
            return sendJson(res, 400, { error: 'New password must be at least 4 characters.' });
        }
        db.prepare('UPDATE users SET password_hash = ?, password_updated = ? WHERE id = ?').run(
            hashPassword(String(body.newPassword)), 'Just now', session.user_id
        );
        return sendJson(res, 200, { ok: true });
    }

    // Admin Users Management
    if (pathname === '/api/users' && method === 'POST') {
        const session = requireAuth(req, res, ['admin']);
        if (!session) return;
        const b = await readBody(req);
        const id = String(b.id || '').trim();
        const role = String(b.role || 'student').trim();
        const name = String(b.name || '').trim();
        const password = String(b.password || 'password123');
        if (!id || !name || !['student', 'teacher', 'admin'].includes(role)) {
            return sendJson(res, 400, { error: 'Valid ID, role, and name are required.' });
        }
        const exists = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
        if (exists) return sendJson(res, 409, { error: `User ID ${id} already exists.` });

        db.prepare(`
            INSERT INTO users (id, role, password_hash, name, subtitle, email, phone, dob, address, department, advisor, emergency_name, emergency_relation, emergency_phone, last_login, password_updated)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Never', 'Set by Admin')
        `).run(
            id, role, hashPassword(password), name,
            String(b.subtitle || (role === 'teacher' ? 'Faculty' : 'Student')),
            String(b.email || `${id.toLowerCase()}@university.edu`),
            String(b.phone || ''),
            String(b.dob || ''),
            String(b.address || ''),
            String(b.department || 'Computer Science'),
            String(b.advisor || 'Dr. Sumit Sharma'),
            String(b.emergencyName || ''),
            String(b.emergencyRelation || 'Guardian'),
            String(b.emergencyPhone || '')
        );
        return sendJson(res, 201, { user: formatUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(id)) });
    }

    if (pathname.startsWith('/api/users/') && method === 'PUT') {
        const session = requireAuth(req, res, ['admin']);
        if (!session) return;
        const targetId = decodeURIComponent(pathname.slice('/api/users/'.length));
        const b = await readBody(req);
        const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
        if (!existing) return sendJson(res, 404, { error: 'User not found.' });

        db.prepare(`
            UPDATE users SET name = ?, subtitle = ?, email = ?, phone = ?, department = ?, advisor = ?, address = ?
            WHERE id = ?
        `).run(
            String(b.name ?? existing.name),
            String(b.subtitle ?? existing.subtitle),
            String(b.email ?? existing.email),
            String(b.phone ?? existing.phone),
            String(b.department ?? existing.department),
            String(b.advisor ?? existing.advisor),
            String(b.address ?? existing.address),
            targetId
        );
        if (b.password && String(b.password).length >= 4) {
            db.prepare('UPDATE users SET password_hash = ?, password_updated = ? WHERE id = ?').run(
                hashPassword(String(b.password)), 'Reset by Admin', targetId
            );
        }
        return sendJson(res, 200, { user: formatUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(targetId)) });
    }

    if (pathname.startsWith('/api/users/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin']);
        if (!session) return;
        const targetId = decodeURIComponent(pathname.slice('/api/users/'.length));
        if (targetId === session.user_id) {
            return sendJson(res, 400, { error: 'Cannot delete the currently logged-in admin.' });
        }
        db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
        return sendJson(res, 200, { ok: true });
    }

    // Courses
    if (pathname === '/api/courses' && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const b = await readBody(req);
        const code = String(b.code || '').trim().toUpperCase();
        const name = String(b.name || '').trim();
        const instructor = String(b.instructor || '').trim();
        const credits = Number(b.credits || 3);
        const syllabus = Array.isArray(b.syllabus) ? b.syllabus : String(b.syllabus || '').split('\n').map(s => s.trim()).filter(Boolean);
        if (!code || !name || !instructor) return sendJson(res, 400, { error: 'Code, name, and instructor required.' });

        db.prepare(`
            INSERT INTO courses (code, name, instructor, credits, syllabus_json) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(code) DO UPDATE SET name=excluded.name, instructor=excluded.instructor, credits=excluded.credits, syllabus_json=excluded.syllabus_json
        `).run(code, name, instructor, credits, JSON.stringify(syllabus));
        return sendJson(res, 201, { ok: true });
    }

    if (pathname.startsWith('/api/courses/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin']);
        if (!session) return;
        const code = decodeURIComponent(pathname.slice('/api/courses/'.length));
        db.prepare('DELETE FROM courses WHERE code = ?').run(code);
        return sendJson(res, 200, { ok: true });
    }

    // Materials
    if (pathname === '/api/materials' && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const b = await readBody(req);
        const info = db.prepare('INSERT INTO materials (course, title, type, posted, size, summary) VALUES (?, ?, ?, ?, ?, ?)').run(
            String(b.course), String(b.title), String(b.type || 'PDF'),
            String(b.posted || new Date().toISOString().split('T')[0]),
            String(b.size || '1.5 MB'), String(b.summary || '')
        );
        return sendJson(res, 201, { id: info.lastInsertRowid });
    }

    if (pathname.startsWith('/api/materials/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.slice('/api/materials/'.length));
        db.prepare('DELETE FROM materials WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
    }

    // Attendance
    if (pathname === '/api/attendance' && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const b = await readBody(req);
        const user = db.prepare('SELECT name FROM users WHERE id = ?').get(session.user_id);
        const info = db.prepare('INSERT INTO attendance (student_id, date, course, topic, status, recorded_by) VALUES (?, ?, ?, ?, ?, ?)').run(
            String(b.studentId || 'CS2021001'), String(b.date), String(b.course),
            String(b.topic), String(b.status || 'Present'), String(b.recordedBy || user.name)
        );
        return sendJson(res, 201, { id: info.lastInsertRowid });
    }

    if (pathname.startsWith('/api/attendance/') && method === 'PUT') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.slice('/api/attendance/'.length));
        const b = await readBody(req);
        db.prepare('UPDATE attendance SET status = ? WHERE id = ?').run(String(b.status), id);
        return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith('/api/attendance/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.slice('/api/attendance/'.length));
        db.prepare('DELETE FROM attendance WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
    }

    // Timetable
    if (pathname === '/api/timetable' && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const b = await readBody(req);
        const info = db.prepare('INSERT INTO timetable (day, time, course, room, instructor, type) VALUES (?, ?, ?, ?, ?, ?)').run(
            String(b.day), String(b.time), String(b.course), String(b.room), String(b.instructor), String(b.type || 'lecture')
        );
        return sendJson(res, 201, { id: info.lastInsertRowid });
    }

    if (pathname.startsWith('/api/timetable/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.slice('/api/timetable/'.length));
        db.prepare('DELETE FROM timetable WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
    }

    // Assignments & Submissions
    if (pathname === '/api/assignments' && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const b = await readBody(req);
        const info = db.prepare('INSERT INTO assignments (course, title, description, due_date) VALUES (?, ?, ?, ?)').run(
            String(b.course), String(b.title), String(b.description), String(b.dueDate)
        );
        return sendJson(res, 201, { id: info.lastInsertRowid });
    }

    if (/^\/api\/assignments\/\d+\/submit$/.test(pathname) && method === 'POST') {
        const session = requireAuth(req, res, ['student']);
        if (!session) return;
        const id = Number(pathname.split('/')[3]);
        const b = await readBody(req);
        const assign = db.prepare('SELECT due_date FROM assignments WHERE id = ?').get(id);
        if (!assign) return sendJson(res, 404, { error: 'Assignment not found.' });
        const today = new Date().toISOString().split('T')[0];
        const status = today > assign.due_date ? 'late' : 'submitted';

        db.prepare(`
            INSERT INTO submissions (assignment_id, student_id, status, submission_date, submitted_file, submitted_notes)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(assignment_id, student_id) DO UPDATE SET
                status = excluded.status, submission_date = excluded.submission_date,
                submitted_file = excluded.submitted_file, submitted_notes = excluded.submitted_notes
        `).run(id, session.user_id, status, today, String(b.submittedFile || 'submission.pdf'), String(b.submittedNotes || ''));
        return sendJson(res, 200, { ok: true, status });
    }

    if (/^\/api\/submissions\/\d+\/grade$/.test(pathname) && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const subId = Number(pathname.split('/')[3]);
        const b = await readBody(req);
        db.prepare('UPDATE submissions SET grade = ?, feedback = ? WHERE id = ?').run(
            String(b.grade || ''), String(b.feedback || ''), subId
        );
        return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith('/api/assignments/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.slice('/api/assignments/'.length));
        db.prepare('DELETE FROM assignments WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
    }

    // Marks
    if (pathname === '/api/marks' && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const b = await readBody(req);
        const studentId = String(b.studentId || 'CS2021001');
        const semester = String(b.semester || 'Spring 2025');
        const course = String(b.course || '').trim();
        const code = String(b.code || '').trim().toUpperCase();
        const credits = Number(b.credits || 3);
        const percentage = Number(b.percentage);
        const grade = percentageToGrade(percentage);

        db.prepare(`
            INSERT INTO marks (student_id, semester, course, code, credits, grade, percentage)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(student_id, semester, code) DO UPDATE SET
                course = excluded.course, credits = excluded.credits, grade = excluded.grade, percentage = excluded.percentage
        `).run(studentId, semester, course, code, credits, grade, percentage);
        return sendJson(res, 201, { ok: true, grade });
    }

    if (pathname.startsWith('/api/marks/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.slice('/api/marks/'.length));
        db.prepare('DELETE FROM marks WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
    }

    // Announcements
    if (pathname === '/api/announcements' && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const b = await readBody(req);
        const user = db.prepare('SELECT name FROM users WHERE id = ?').get(session.user_id);
        const info = db.prepare('INSERT INTO announcements (title, date, course, content, important, author) VALUES (?, ?, ?, ?, ?, ?)').run(
            String(b.title), new Date().toISOString().split('T')[0],
            String(b.course || 'All Courses'), String(b.content),
            b.important ? 1 : 0, user.name
        );
        return sendJson(res, 201, { id: info.lastInsertRowid });
    }

    if (pathname === '/api/announcements/read-all' && method === 'POST') {
        const session = requireAuth(req, res);
        if (!session) return;
        const rows = db.prepare('SELECT id FROM announcements').all();
        const stmt = db.prepare('INSERT OR IGNORE INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)');
        rows.forEach(r => stmt.run(r.id, session.user_id));
        return sendJson(res, 200, { ok: true });
    }

    if (/^\/api\/announcements\/\d+\/read$/.test(pathname) && method === 'POST') {
        const session = requireAuth(req, res);
        if (!session) return;
        const id = Number(pathname.split('/')[3]);
        db.prepare('INSERT OR IGNORE INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)').run(id, session.user_id);
        return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith('/api/announcements/') && method === 'DELETE') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.slice('/api/announcements/'.length));
        db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
    }

    // Doubts
    if (pathname === '/api/doubts' && method === 'POST') {
        const session = requireAuth(req, res);
        if (!session) return;
        const b = await readBody(req);
        const info = db.prepare('INSERT INTO doubts (course, student_id, question, date) VALUES (?, ?, ?, ?)').run(
            String(b.course), session.user_id, String(b.question), new Date().toISOString().split('T')[0]
        );
        return sendJson(res, 201, { id: info.lastInsertRowid });
    }

    if (/^\/api\/doubts\/\d+\/reply$/.test(pathname) && method === 'POST') {
        const session = requireAuth(req, res, ['admin', 'teacher']);
        if (!session) return;
        const id = Number(pathname.split('/')[3]);
        const b = await readBody(req);
        const user = db.prepare('SELECT name FROM users WHERE id = ?').get(session.user_id);
        db.prepare('UPDATE doubts SET answer = ?, answered_by = ? WHERE id = ?').run(String(b.answer), user.name, id);
        return sendJson(res, 200, { ok: true });
    }

    // Admin reset demo DB
    if (pathname === '/api/admin/reset' && method === 'POST') {
        const session = requireAuth(req, res, ['admin']);
        if (!session) return;
        seedDatabase(true);
        return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'API route not found.' });
}

function serveStatic(req, res, urlObj) {
    let relPath = decodeURIComponent(urlObj.pathname);
    if (relPath === '/') relPath = '/index.html';
    const filePath = path.normalize(path.join(ROOT_DIR, relPath));

    if (!filePath.startsWith(ROOT_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    // Do not expose server.js or sqlite db directly
    if (path.basename(filePath) === 'server.js' || filePath.endsWith('.db')) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.readFile(filePath, (err, content) => {
        if (err) {
            res.writeHead(err.code === 'ENOENT' ? 404 : 500);
            return res.end(err.code === 'ENOENT' ? 'Not Found' : 'Server Error');
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(content);
    });
}

const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    try {
        if (urlObj.pathname.startsWith('/api/')) {
            await handleApi(req, res, urlObj);
        } else {
            serveStatic(req, res, urlObj);
        }
    } catch (err) {
        console.error(err);
        sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
});

server.listen(PORT, () => {
    console.log(`Class Connect server running at http://localhost:${PORT}`);
    console.log(`SQLite database: ${DB_PATH}`);
});
