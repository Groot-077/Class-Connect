(function(window) {
    const STORAGE_KEY = 'classConnectData_v2';
    const isServerMode = window.location.protocol === 'http:' || window.location.protocol === 'https:';

    const DEFAULT_LOCAL = {
        credentials: {
            students: { 'CS2021001': 'student123', 'CS2021002': 'student123' },
            teachers: { 'TCH101': 'teacher123' },
            admins: { 'ADMIN01': 'admin123' }
        },
        profiles: {
            'student:CS2021001': {
                id: 'CS2021001', role: 'student', name: 'Jaipal Prakash',
                subtitle: 'Computer Science Major • Batch 2021', avatar: 'IMG_20250320_153202_120.webp',
                email: 'jaipal.prakash@university.edu', phone: '+1 234 567 890', dob: '2000-01-01',
                address: '123 University Ave, Campus City', department: 'Computer Science', advisor: 'Dr. Sumit Sharma',
                emergencyName: 'Archana Kumari', emergencyRelation: 'Mother', emergencyPhone: '+1 987 654 321',
                lastLogin: 'Today, 10:30 AM', passwordUpdated: '3 months ago'
            },
            'teacher:TCH101': {
                id: 'TCH101', role: 'teacher', name: 'Dr. Sumit Sharma',
                subtitle: 'Associate Professor • Computer Science', avatar: 'IMG_20250320_153202_120.webp',
                email: 'sumit.sharma@university.edu', phone: '+1 555 234 5678', dob: '1984-06-14',
                address: 'Faculty Block B, Room 304', department: 'Computer Science', advisor: 'Dept Chair',
                emergencyName: 'Meera Sharma', emergencyRelation: 'Spouse', emergencyPhone: '+1 555 987 6543',
                lastLogin: 'Today, 09:15 AM', passwordUpdated: '1 month ago'
            },
            'admin:ADMIN01': {
                id: 'ADMIN01', role: 'admin', name: 'College Registrar Office',
                subtitle: 'Institution Administrator • Academic Affairs', avatar: 'IMG_20250320_153202_120.webp',
                email: 'registrar@university.edu', phone: '+1 800 555 0199', dob: '1990-01-01',
                address: 'Administration Building, Suite 100', department: 'Administration', advisor: 'Board of Academics',
                emergencyName: 'IT Helpdesk', emergencyRelation: 'Support', emergencyPhone: '+1 800 555 0100',
                lastLogin: 'Today', passwordUpdated: 'Recently'
            }
        },
        courses: [
            { code: 'CS201', name: 'Data Structures', instructor: 'Dr. Smith', credits: 4, syllabus: ['Arrays, Linked Lists, Stacks & Queues', 'Trees, BST, AVL & Heaps', 'Graphs & Hashing'] },
            { code: 'CS202', name: 'Algorithms', instructor: 'Dr. Williams', credits: 4, syllabus: ['Asymptotic Analysis', 'Sorting & Divide and Conquer', 'Dynamic Programming & Graphs'] },
            { code: 'CS215', name: 'Web Programming', instructor: 'Prof. Johnson', credits: 3, syllabus: ['HTML5, CSS3 & Grid', 'DOM & Async JS', 'REST APIs & Databases'] },
            { code: 'CS220', name: 'Database Systems', instructor: 'Dr. Lee', credits: 3, syllabus: ['ER Modeling', 'SQL & Indexing', 'Normalization & Transactions'] },
            { code: 'CS230', name: 'Operating Systems', instructor: 'Dr. Brown', credits: 3, syllabus: ['Processes & Scheduling', 'Deadlocks & Sync', 'Virtual Memory'] },
            { code: 'CS240', name: 'Software Engineering', instructor: 'Dr. Garcia', credits: 3, syllabus: ['SDLC & Agile', 'UML & Patterns', 'Testing & CI/CD'] }
        ],
        materials: [
            { id: 1, course: 'Data Structures', title: 'Lecture 1: Introduction & Arrays', type: 'PDF', posted: '2025-01-15', size: '2.4 MB', summary: 'Memory layout and Big-O basics.' },
            { id: 2, course: 'Algorithms', title: 'Sorting Complexity Notes', type: 'PDF', posted: '2025-01-18', size: '1.9 MB', summary: 'MergeSort, QuickSort, HeapSort comparisons.' }
        ],
        attendance: [
            { id: 1, studentId: 'CS2021001', date: '2025-05-15', course: 'Data Structures', topic: 'Lecture - Trees', status: 'Present', recordedBy: 'Dr. Smith' },
            { id: 2, studentId: 'CS2021001', date: '2025-05-12', course: 'Algorithms', topic: 'Lab - Sorting', status: 'Present', recordedBy: 'Dr. Williams' },
            { id: 3, studentId: 'CS2021001', date: '2025-05-10', course: 'Database Systems', topic: 'Lecture - Normalization', status: 'Late', recordedBy: 'Dr. Lee' },
            { id: 4, studentId: 'CS2021001', date: '2025-05-08', course: 'Operating Systems', topic: 'Lecture - Memory', status: 'Absent', recordedBy: 'Dr. Brown' }
        ],
        timetable: [
            { id: 1, day: 'Monday', time: '08:00 - 09:30', course: 'Data Structures', room: 'Lecture Hall A', instructor: 'Dr. Smith', type: 'lecture' },
            { id: 2, day: 'Tuesday', time: '08:00 - 09:30', course: 'Web Programming', room: 'Lecture Hall C', instructor: 'Prof. Johnson', type: 'lecture' },
            { id: 3, day: 'Wednesday', time: '08:00 - 09:30', course: 'Algorithms', room: 'Lecture Hall B', instructor: 'Dr. Williams', type: 'lecture' }
        ],
        assignments: [
            { id: 1, course: 'Data Structures', title: 'Binary Search Tree Implementation', description: 'Implement BST insert, delete, search with unit tests.', dueDate: '2026-12-18', status: 'pending', submitted: false },
            { id: 2, course: 'Algorithms', title: 'Sorting Algorithms Analysis', description: 'Compare sorting algorithms with complexity benchmarks.', dueDate: '2026-12-10', status: 'submitted', submitted: true, submissionDate: '2026-12-09', submittedFile: 'sorting_analysis.pdf', grade: '92/100', feedback: 'Good work!' }
        ],
        marksBySemester: {
            'Spring 2025': [
                { id: 1, course: 'Data Structures', code: 'CS201', credits: 4, grade: 'A', percentage: 92 },
                { id: 2, course: 'Algorithms', code: 'CS202', credits: 4, grade: 'A', percentage: 94 },
                { id: 3, course: 'Database Systems', code: 'CS220', credits: 3, grade: 'B+', percentage: 87 }
            ]
        },
        totalDegreeCredits: 162,
        priorCreditsCompleted: 62,
        announcements: [
            { id: 1, title: 'Exam Schedule Update', date: '2026-12-10', course: 'All Courses', content: 'Final exam schedule updated. Check Timetable for rooms.', important: true, author: 'College Registrar Office', read: false }
        ],
        doubts: [
            { id: 1, course: 'Data Structures', studentId: 'CS2021001', question: 'Should delete() prefer in-order successor or predecessor?', answer: 'Either works with proper unit tests.', answeredBy: 'Dr. Sumit Sharma', date: '2026-12-09' }
        ]
    };

    let _serverState = null;

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function getLocalData() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            const seeded = clone(DEFAULT_LOCAL);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
            return seeded;
        }
        try { return JSON.parse(raw); } catch {
            const seeded = clone(DEFAULT_LOCAL);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
            return seeded;
        }
    }

    function saveLocalData(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    async function api(method, url, body = null) {
        const token = localStorage.getItem('authToken') || '';
        const opts = {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            }
        };
        if (body !== null) opts.body = JSON.stringify(body);
        const res = await fetch(url, opts);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            if (res.status === 401 && !url.includes('/login')) {
                localStorage.removeItem('authToken');
                localStorage.removeItem('currentUser');
                localStorage.removeItem('userType');
                window.location.href = 'login.html';
            }
            throw new Error(json.error || `Request failed (${res.status})`);
        }
        return json;
    }

    function getData() {
        if (isServerMode && _serverState) return _serverState;
        return getLocalData();
    }

    async function reloadState(studentId = null) {
        if (!isServerMode) return getLocalData();
        const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
        _serverState = await api('GET', `/api/bootstrap${qs}`);
        return _serverState;
    }

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getSession() {
        const userId = localStorage.getItem('currentUser');
        const userType = localStorage.getItem('userType') || 'student';
        const token = localStorage.getItem('authToken');
        if (!userId || (isServerMode && !token)) return null;
        return { userId, userType, token };
    }

    function getCurrentProfile() {
        if (isServerMode && _serverState && _serverState.profile) {
            return _serverState.profile;
        }
        const session = getSession();
        if (!session) return null;
        const data = getLocalData();
        return data.profiles[`${session.userType}:${session.userId}`] || {
            id: session.userId, role: session.userType, name: session.userId,
            subtitle: session.userType, avatar: 'IMG_20250320_153202_120.webp',
            email: `${session.userId.toLowerCase()}@university.edu`, phone: '', dob: '',
            address: '', department: 'Computer Science', advisor: '', emergencyName: '',
            emergencyRelation: '', emergencyPhone: '', lastLogin: 'Now', passwordUpdated: 'Recently'
        };
    }

    function showToast(message, type = 'info') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icon = type === 'success' ? 'bx-check-circle' : type === 'error' ? 'bx-error-circle' : 'bx-info-circle';
        toast.innerHTML = `<i class='bx ${icon}'></i><span>${escapeHtml(message)}</span>`;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3200);
    }

    function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8;') {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function computeAttendanceStats(records) {
        const total = records.length;
        const present = records.filter(r => r.status === 'Present').length;
        const late = records.filter(r => r.status === 'Late').length;
        const absent = records.filter(r => r.status === 'Absent').length;
        const rate = total ? Math.round(((present + late * 0.5) / total) * 100) : 0;
        return { total, present, late, absent, rate };
    }

    function gradeToPoints(grade) {
        const map = { 'A+': 10, 'A': 9.5, 'A-': 9.0, 'B+': 8.5, 'B': 8.0, 'B-': 7.5, 'C+': 7.0, 'C': 6.5, 'C-': 6.0, 'D': 5.0, 'F': 0 };
        return map[grade] ?? 0;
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

    function computeSemesterGPA(courses) {
        if (!courses || !courses.length) return { gpa: 0, credits: 0 };
        let totalPts = 0, totalCredits = 0;
        courses.forEach(c => {
            totalPts += gradeToPoints(c.grade) * Number(c.credits || 0);
            totalCredits += Number(c.credits || 0);
        });
        return { gpa: totalCredits ? (totalPts / totalCredits) : 0, credits: totalCredits };
    }

    function computeOverallMarks(data) {
        const allSemesters = Object.values(data.marksBySemester || {});
        let totalPts = 0, semesterCredits = 0;
        allSemesters.forEach(list => {
            list.forEach(c => {
                totalPts += gradeToPoints(c.grade) * Number(c.credits || 0);
                semesterCredits += Number(c.credits || 0);
            });
        });
        const cgpa = semesterCredits ? (totalPts / semesterCredits) : 0;
        const completedCredits = (data.priorCreditsCompleted || 0) + semesterCredits;
        const totalDegreeCredits = data.totalDegreeCredits || 162;
        const progressPct = Math.min(100, Math.round((completedCredits / totalDegreeCredits) * 100));
        return { cgpa, completedCredits, totalDegreeCredits, progressPct };
    }

    function getNavItems(role) {
        const items = [
            { key: 'home', href: 'home.html', icon: 'bx-home-alt', label: 'Home' }
        ];
        if (role === 'admin') {
            items.push({ key: 'admin', href: 'admin.html', icon: 'bx-shield-quarter', label: 'School Admin' });
        }
        items.push(
            { key: 'profile', href: 'profile.html', icon: 'bx-user', label: 'Profile' },
            { key: 'attendance', href: 'attendance.html', icon: 'bx-calendar-check', label: 'Attendance' },
            { key: 'timetable', href: 'timetable.html', icon: 'bx-time-five', label: 'Timetable' },
            { key: 'assignments', href: 'assignments.html', icon: 'bx-task', label: 'Assignments' },
            { key: 'marks', href: 'marks.html', icon: 'bx-bar-chart-alt-2', label: 'Marks' },
            { key: 'course', href: 'course.html', icon: 'bx-book-open', label: 'Courses' },
            { key: 'announcements', href: 'announcements.html', icon: 'bx-bell', label: 'Announcements' }
        );
        return items;
    }

    function renderNotifications() {
        const data = getData();
        const badge = document.getElementById('notif-badge');
        const list = document.getElementById('notif-list');
        if (!badge || !list) return;

        const unreadCount = (data.announcements || []).filter(a => !a.read).length;
        if (unreadCount > 0) {
            badge.style.display = 'flex';
            badge.textContent = unreadCount;
        } else {
            badge.style.display = 'none';
        }

        const pendingAssignments = (data.assignments || []).filter(a => !a.submitted).slice(0, 2);
        let html = '';
        (data.announcements || []).slice(0, 4).forEach(a => {
            html += `
                <a href="announcements.html" class="notif-item ${a.read ? '' : 'unread'}">
                    <div class="notif-item-title">${a.important ? '🔴 ' : ''}${escapeHtml(a.title)}</div>
                    <div class="notif-item-meta">${escapeHtml(a.course)} • ${escapeHtml(a.date)}</div>
                </a>
            `;
        });
        pendingAssignments.forEach(p => {
            html += `
                <a href="assignments.html" class="notif-item">
                    <div class="notif-item-title">📝 Due: ${escapeHtml(p.title)}</div>
                    <div class="notif-item-meta">${escapeHtml(p.course)} • Due ${escapeHtml(p.dueDate)}</div>
                </a>
            `;
        });
        list.innerHTML = html || '<div class="notif-item">No notifications</div>';
    }

    function renderShell(activeKey, session) {
        const profile = getCurrentProfile();
        const headerTarget = document.getElementById('app-header');
        const sidebarTarget = document.getElementById('app-sidebar');

        if (headerTarget) {
            headerTarget.className = 'header';
            headerTarget.innerHTML = `
                <div class="header-left">
                    <button class="menu-toggle" id="menu-toggle" aria-label="Toggle Menu"><i class='bx bx-menu'></i></button>
                    <a href="home.html" class="title"><i class='bx bxs-graduation'></i> Class Connect</a>
                </div>
                <div class="user-controls">
                    <div class="notif-wrapper">
                        <button class="notif-btn" id="notif-btn" aria-label="Notifications">
                            <i class='bx bx-bell'></i>
                            <span class="notif-badge" id="notif-badge">0</span>
                        </button>
                        <div class="notif-dropdown" id="notif-dropdown">
                            <div class="notif-header">
                                <span>Notifications</span>
                                <button class="notif-mark-btn" id="mark-all-read">Mark all read</button>
                            </div>
                            <div id="notif-list"></div>
                        </div>
                    </div>
                    <span class="role-pill ${escapeHtml(session.userType)}">${escapeHtml(session.userType)}</span>
                    <span id="user-display">${escapeHtml(profile.name)} (${escapeHtml(session.userId)})</span>
                    <button id="signout-btn" class="signout-button">Sign Out</button>
                </div>
            `;
        }

        if (sidebarTarget) {
            sidebarTarget.className = 'sidebar';
            const navHtml = getNavItems(session.userType).map(item => `
                <li class="${item.key === activeKey ? 'active' : ''}">
                    <a href="${item.href}" title="${item.label}">
                        <i class='bx ${item.icon}'></i>
                        <span>${item.label}</span>
                    </a>
                </li>
            `).join('');

            const footerHtml = session.userType === 'admin'
                ? `<div class="sidebar-footer">
                       <button class="reset-demo-btn" id="reset-demo-btn" title="Reset Demo Database">
                           <i class='bx bx-reset'></i><span>Reset Demo DB</span>
                       </button>
                   </div>`
                : '';

            sidebarTarget.innerHTML = `<ul>${navHtml}</ul>${footerHtml}`;
        }

        const signoutBtn = document.getElementById('signout-btn');
        if (signoutBtn) {
            signoutBtn.addEventListener('click', async () => {
                if (isServerMode) {
                    try { await api('POST', '/api/logout'); } catch {}
                }
                localStorage.removeItem('authToken');
                localStorage.removeItem('currentUser');
                localStorage.removeItem('userType');
                window.location.href = 'login.html';
            });
        }

        const menuToggle = document.getElementById('menu-toggle');
        if (menuToggle && sidebarTarget) {
            menuToggle.addEventListener('click', () => sidebarTarget.classList.toggle('open'));
        }

        const notifBtn = document.getElementById('notif-btn');
        const notifDropdown = document.getElementById('notif-dropdown');
        if (notifBtn && notifDropdown) {
            notifBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                notifDropdown.classList.toggle('open');
            });
            document.addEventListener('click', (e) => {
                if (!notifDropdown.contains(e.target) && e.target !== notifBtn) {
                    notifDropdown.classList.remove('open');
                }
            });
        }

        const markAllBtn = document.getElementById('mark-all-read');
        if (markAllBtn) {
            markAllBtn.addEventListener('click', async () => {
                if (isServerMode) {
                    await api('POST', '/api/announcements/read-all');
                    await reloadState();
                } else {
                    const data = getLocalData();
                    data.announcements.forEach(a => { a.read = true; });
                    saveLocalData(data);
                }
                renderNotifications();
                showToast('All announcements marked as read', 'success');
            });
        }

        const resetBtn = document.getElementById('reset-demo-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', async () => {
                if (!confirm('Reset the school/college database back to default demo records?')) return;
                if (isServerMode) {
                    await api('POST', '/api/admin/reset');
                } else {
                    saveLocalData(clone(DEFAULT_LOCAL));
                }
                window.location.reload();
            });
        }

        renderNotifications();
    }

    async function boot(activeKey, onReady) {
        const session = getSession();
        if (!session) {
            window.location.replace('login.html');
            return;
        }
        try {
            if (isServerMode) {
                await reloadState();
            }
            renderShell(activeKey, session);
            if (typeof onReady === 'function') {
                onReady(session, getData());
            }
        } catch (err) {
            console.error(err);
            showToast(err.message || 'Failed to load data from server', 'error');
        }
    }

    window.ClassConnect = {
        isServerMode,
        api,
        getData,
        saveLocalData,
        reloadState,
        escapeHtml,
        getSession,
        getCurrentProfile,
        boot,
        renderNotifications,
        showToast,
        downloadTextFile,
        computeAttendanceStats,
        computeSemesterGPA,
        computeOverallMarks,
        gradeToPoints,
        percentageToGrade
    };
})(window);
