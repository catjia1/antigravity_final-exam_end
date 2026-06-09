/**
 * Task Mate - Learning Management Service (LMS)
 * Core Application Script
 */

// Global App Config
const CONFIG = {
    SYSTEM_DATE: '2026-06-09',
    SYSTEM_TIME: '16:12:23',
    SYSTEM_DATETIME: new Date('2026-06-09T16:12:23')
};

class TaskMateApp {
    constructor() {
        this.state = {
            users: [],
            currentUser: null,
            courses: [],
            assignments: [],
            exams: [],
            notifications: []
        };
        
        // Calendar specific state
        this.calendarDate = new Date(CONFIG.SYSTEM_DATETIME); // starts at June 2026
        this.calendarViewMode = 'monthly'; // 'monthly', 'weekly', 'daily'
        
        this.init();
    }

    init() {
        // Load data from LocalStorage
        this.loadState();
        
        // Setup initial dummy data if no users exist
        this.setupDummyData();
        
        // Setup Event Listeners
        this.bindEvents();
        
        // Init SPA Router
        this.initRouter();
        
        // Run Notification Engine
        this.runNotificationEngine();
    }

    // ================= DATA LOGIC & LOCALSTORAGE =================
    loadState() {
        try {
            const savedState = localStorage.getItem('taskmate_state');
            if (savedState) {
                this.state = JSON.parse(savedState);
            }
        } catch (e) {
            console.error('State load error:', e);
        }
    }

    saveState() {
        try {
            localStorage.setItem('taskmate_state', JSON.stringify(this.state));
        } catch (e) {
            console.error('State save error:', e);
        }
    }

    setupDummyData() {
        // Only run if the state is empty (or has no users)
        if (this.state.users.length === 0) {
            // 1. Create a default test user
            const testUser = {
                name: '김철수',
                sid: '2024012345',
                email: 'test@university.ac.kr',
                password: 'password123'
            };
            this.state.users.push(testUser);

            // Set current logged in user to null initially so user starts at signup
            this.state.currentUser = null;

            // 2. Default Courses
            this.state.courses = [
                { id: 'c1', name: '소프트웨어 프로그래밍', professor: '김민준 교수', classroom: '정보공학관 201호' },
                { id: 'c2', name: '알고리즘 및 자료구조', professor: '이서준 교수', classroom: '제2공학관 405호' },
                { id: 'c3', name: '인공지능 입문', professor: '박지우 교수', classroom: '창의학습관 103호' },
                { id: 'c4', name: '컴퓨터 네트워크', professor: '최예준 교수', classroom: 'IT융합관 502호' }
            ];

            // 3. Default Assignments
            this.state.assignments = [
                { id: 'a1', courseId: 'c1', name: 'HTML/CSS 포트폴리오 웹사이트 제작', description: '학습 내용을 바탕으로 순수 HTML, CSS만을 사용해 깔끔하고 완성도 높은 개인 포트폴리오 웹사이트를 설계하여 제출하세요. 반응형 디자인 필수.', dueDate: '2026-06-12T23:59', priority: 'high', completed: false },
                { id: 'a2', courseId: 'c2', name: '최소 신장 트리(MST) 알고리즘 구현', description: 'Kruskal 혹은 Prim 알고리즘 중 하나를 선택해 인접 행렬 형태의 그래프에서 MST를 찾아내는 코드를 작성하십시오. 분석 보고서 제출 포함.', dueDate: '2026-06-16T18:00', priority: 'medium', completed: false },
                { id: 'a3', courseId: 'c3', name: '머신러닝 선형 회귀 분석 보고서', description: '제공된 데이터셋(주택 가격 예측)을 다중 선형 회귀 기법을 통해 분석하고, 계수 값 및 오차 평가 결과를 한글 보고서로 작성하여 제출하시오.', dueDate: '2026-06-08T23:59', priority: 'high', completed: true },
                { id: 'a4', courseId: 'c4', name: 'Wireshark 패킷 캡처 및 분석', description: '웹 브라우저로 특정 사이트에 접속하는 과정 중 TCP 3-Way Handshake 부분을 패킷 덤프하여 각 플래그의 변화를 기술하시오.', dueDate: '2026-06-20T23:59', priority: 'low', completed: false }
            ];

            // 4. Default Exams
            this.state.exams = [
                { id: 'e1', courseId: 'c1', name: '중간 프로젝트 발표 평가', date: '2026-06-10', time: '14:00', location: '정보공학관 201호' },
                { id: 'e2', courseId: 'c2', name: '기말고사 지필 평가', date: '2026-06-19', time: '10:00', location: '제2공학관 405호' },
                { id: 'e3', courseId: 'c3', name: '기말고사 실기 테스트', date: '2026-06-09', time: '16:00', location: '창의학습관 103호' }
            ];

            // 5. Default Notifications (empty initially, engine will populate)
            this.state.notifications = [];

            this.saveState();
        }
    }

    // ================= BIND EVENT LISTENERS =================
    bindEvents() {
        // Auth Forms
        document.getElementById('form-login').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('form-signup').addEventListener('submit', (e) => this.handleSignup(e));

        // Sidebar Logout & Topbar Profile logout
        document.getElementById('btn-sidebar-logout').addEventListener('click', () => this.handleLogout());
        document.getElementById('btn-profile-logout').addEventListener('click', () => this.handleLogout());

        // Profile Edit Form
        document.getElementById('form-profile-edit').addEventListener('submit', (e) => this.handleProfileEdit(e));

        // Responsive sidebar toggles
        document.getElementById('btn-mobile-nav-toggle').addEventListener('click', () => this.toggleMobileSidebar(true));
        document.getElementById('sidebar-overlay').addEventListener('click', () => this.toggleMobileSidebar(false));

        // Notification center dropdown toggle
        const notifBtn = document.getElementById('btn-notification-toggle');
        const notifDropdown = document.getElementById('notification-dropdown');
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.toggle('show');
        });
        document.addEventListener('click', () => {
            notifDropdown.classList.remove('show');
        });
        notifDropdown.addEventListener('click', (e) => e.stopPropagation());

        // Mark all notifications read
        document.getElementById('btn-notification-read-all').addEventListener('click', () => this.markAllNotificationsRead());

        // Quick search box in topbar
        document.getElementById('topbar-search').addEventListener('input', (e) => this.handleGlobalSearch(e.target.value));

        // Assignment filters
        document.getElementById('assignment-filter-course').addEventListener('change', () => this.renderAssignments());
        document.getElementById('assignment-sort').addEventListener('change', () => this.renderAssignments());
        document.getElementById('assignment-search').addEventListener('input', () => this.renderAssignments());

        // Calendar filters and controls
        document.getElementById('btn-calendar-monthly').addEventListener('click', () => this.setCalendarViewMode('monthly'));
        document.getElementById('btn-calendar-weekly').addEventListener('click', () => this.setCalendarViewMode('weekly'));
        document.getElementById('btn-calendar-daily').addEventListener('click', () => this.setCalendarViewMode('daily'));
        
        document.getElementById('btn-calendar-prev').addEventListener('click', () => this.navigateCalendar(-1));
        document.getElementById('btn-calendar-today').addEventListener('click', () => this.navigateCalendar(0));
        document.getElementById('btn-calendar-next').addEventListener('click', () => this.navigateCalendar(1));

        document.querySelectorAll('input[name="calendar-type-filter"]').forEach(el => {
            el.addEventListener('change', () => this.renderCalendar());
        });
        document.getElementById('calendar-search').addEventListener('input', () => this.renderCalendar());

        // Close modal overlay on background click
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'modal-overlay') this.closeModal();
        });
    }

    // ================= SPA ROUTER =================
    initRouter() {
        const handleRoute = () => {
            const hash = window.location.hash || '#dashboard';
            const isLoggedIn = this.state.currentUser !== null;

            // Route mapping
            if (!isLoggedIn) {
                if (hash === '#signup') {
                    this.showView('signup');
                } else {
                    window.location.hash = '#login';
                    this.showView('login');
                }
            } else {
                if (hash === '#login' || hash === '#signup') {
                    window.location.hash = '#dashboard';
                } else {
                    const viewName = hash.replace('#', '');
                    this.showView(viewName);
                }
            }
        };

        window.addEventListener('hashchange', handleRoute);
        window.addEventListener('DOMContentLoaded', handleRoute);
    }

    showView(viewName) {
        // Toggle Sidebar visibility for mobile
        this.toggleMobileSidebar(false);

        // Hide all views
        const views = ['login', 'signup', 'dashboard', 'courses', 'assignments', 'exams', 'calendar', 'profile'];
        views.forEach(v => {
            const el = document.getElementById(`view-${v}`);
            if (el) el.classList.add('hidden');
        });

        const appLayout = document.getElementById('app-layout');
        const viewLogin = document.getElementById('view-login');
        const viewSignup = document.getElementById('view-signup');

        // Check if layout needs to be visible
        if (viewName === 'login' || viewName === 'signup') {
            appLayout.classList.add('hidden');
            if (viewName === 'login') viewLogin.classList.remove('hidden');
            if (viewName === 'signup') viewSignup.classList.remove('hidden');
            return;
        }

        // Inside App views
        appLayout.classList.remove('hidden');
        const targetView = document.getElementById(`view-${viewName}`);
        if (targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('animate-fade-in');
        }

        // Update Topbar header title
        const titles = {
            dashboard: '대시보드',
            courses: '과목 관리',
            assignments: '과제 관리',
            exams: '시험 일정',
            calendar: '종합 캘린더',
            profile: '마이페이지'
        };
        document.getElementById('header-view-title').textContent = titles[viewName] || '대시보드';

        // Update Sidebar Active menu link
        document.querySelectorAll('.nav-item').forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${viewName}`) {
                link.classList.add('active');
            }
        });

        // Load Sidebar user info
        if (this.state.currentUser) {
            document.getElementById('sidebar-user-name').textContent = this.state.currentUser.name;
            document.getElementById('sidebar-user-sid').textContent = this.state.currentUser.sid;
            document.getElementById('sidebar-user-avatar').textContent = this.state.currentUser.name[0] || 'U';
        }

        // Execute View Renderer
        this.renderView(viewName);
    }

    renderView(viewName) {
        // Render view specific components
        switch (viewName) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'courses':
                this.renderCourses();
                break;
            case 'assignments':
                this.renderAssignments();
                break;
            case 'exams':
                this.renderExams();
                break;
            case 'calendar':
                this.renderCalendar();
                break;
            case 'profile':
                this.renderProfile();
                break;
        }

        // Sync and refresh notifications badge & header items
        this.updateNotificationHeader();
    }

    // ================= AUTH HANDLERS =================
    handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const errorDiv = document.getElementById('login-error');
        const errorMsg = document.getElementById('login-error-msg');

        errorDiv.classList.add('hidden');

        // Check credentials
        const user = this.state.users.find(u => u.email === email && u.password === password);
        if (!user) {
            errorDiv.classList.remove('hidden');
            errorMsg.textContent = '이메일 또는 비밀번호가 올바르지 않습니다.';
            return;
        }

        // Success
        this.state.currentUser = user;
        this.saveState();
        
        // Re-run notifications engine for the logged-in user
        this.runNotificationEngine();
        
        // Redirect
        window.location.hash = '#dashboard';
    }

    handleSignup(e) {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const sid = document.getElementById('signup-sid').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value;
        const confirm = document.getElementById('signup-password-confirm').value;
        const errorDiv = document.getElementById('signup-error');
        const errorMsg = document.getElementById('signup-error-msg');

        errorDiv.classList.add('hidden');

        // Validations
        if (password !== confirm) {
            errorDiv.classList.remove('hidden');
            errorMsg.textContent = '비밀번호와 비밀번호 확인이 일치하지 않습니다.';
            return;
        }

        if (password.length < 4) {
            errorDiv.classList.remove('hidden');
            errorMsg.textContent = '비밀번호는 최소 4자 이상이어야 합니다.';
            return;
        }

        // Student ID digits validation
        if (!/^\d+$/.test(sid)) {
            errorDiv.classList.remove('hidden');
            errorMsg.textContent = '학번은 숫자만 입력해야 합니다.';
            return;
        }

        // Duplicate email
        const exists = this.state.users.some(u => u.email === email);
        if (exists) {
            errorDiv.classList.remove('hidden');
            errorMsg.textContent = '이미 가입된 이메일 주소입니다.';
            return;
        }

        // Save
        const newUser = { name, sid, email, password };
        this.state.users.push(newUser);
        this.state.currentUser = newUser;
        this.saveState();

        // Re-run notifications engine
        this.runNotificationEngine();

        // Redirect
        window.location.hash = '#dashboard';
    }

    handleLogout() {
        this.state.currentUser = null;
        this.saveState();
        window.location.hash = '#login';
    }

    handleProfileEdit(e) {
        e.preventDefault();
        const name = document.getElementById('profile-name').value.trim();
        const sid = document.getElementById('profile-sid').value.trim();
        const successDiv = document.getElementById('profile-success');
        const errorDiv = document.getElementById('profile-error');
        const errorMsg = document.getElementById('profile-error-msg');

        successDiv.classList.add('hidden');
        errorDiv.classList.add('hidden');

        if (!/^\d+$/.test(sid)) {
            errorDiv.classList.remove('hidden');
            errorMsg.textContent = '학번은 숫자만 입력해야 합니다.';
            return;
        }

        // Update in session & users list
        const userInList = this.state.users.find(u => u.email === this.state.currentUser.email);
        if (userInList) {
            userInList.name = name;
            userInList.sid = sid;
        }
        
        this.state.currentUser.name = name;
        this.state.currentUser.sid = sid;
        
        this.saveState();
        successDiv.classList.remove('hidden');

        // Update layouts
        document.getElementById('sidebar-user-name').textContent = name;
        document.getElementById('sidebar-user-sid').textContent = sid;
        document.getElementById('sidebar-user-avatar').textContent = name[0];
        document.getElementById('profile-card-name').textContent = name;
        document.getElementById('profile-card-sid').textContent = `학번: ${sid}`;
        document.getElementById('profile-card-avatar').textContent = name[0];
    }

    toggleMobileSidebar(show) {
        const sidebar = document.getElementById('app-sidebar');
        const overlay = document.getElementById('sidebar-overlay');
        if (show) {
            sidebar.classList.add('show');
            overlay.classList.remove('hidden');
        } else {
            sidebar.classList.remove('show');
            overlay.classList.add('hidden');
        }
    }

    // ================= NOTIFICATION ENGINE =================
    runNotificationEngine() {
        if (!this.state.currentUser) return;
        const currentUserId = this.state.currentUser.email;

        // Current simulated date relative calculation
        const baseDate = new Date(CONFIG.SYSTEM_DATE + 'T00:00:00');

        // Helper to check if alert already exists
        const alertExists = (key, val) => {
            return this.state.notifications.some(n => n.userId === currentUserId && n[key] === val);
        };

        const newNotifications = [];

        // 1. Scan Assignments
        this.state.assignments.forEach(asg => {
            if (asg.completed) return;

            const diffDays = this.getDiffDays(asg.dueDate, CONFIG.SYSTEM_DATE);

            // Due alert points: 7 days, 3 days, 1 day
            const points = [7, 3, 1];
            points.forEach(p => {
                if (diffDays === p) {
                    const alertKey = `asg_${asg.id}_d_${p}`;
                    if (!alertExists('alertKey', alertKey)) {
                        newNotifications.push({
                            id: 'notif_' + Math.random().toString(36).substr(2, 9),
                            userId: currentUserId,
                            alertKey: alertKey,
                            type: p === 1 ? 'danger' : 'warning',
                            title: p === 1 ? '과제 제출 마감 임박!' : '과제 마감 예고',
                            message: `[${this.getCourseName(asg.courseId)}] '${asg.name}' 과제 제출이 ${p}일 남았습니다.`,
                            date: CONFIG.SYSTEM_DATE,
                            read: false
                        });
                    }
                }
            });
        });

        // 2. Scan Exams
        this.state.exams.forEach(exam => {
            const diffDays = this.getDiffDays(exam.date, CONFIG.SYSTEM_DATE);

            // Points: 7 days, 3 days, 1 day, 0 days (D-Day)
            const points = [7, 3, 1, 0];
            points.forEach(p => {
                if (diffDays === p) {
                    const alertKey = `exam_${exam.id}_d_${p}`;
                    if (!alertExists('alertKey', alertKey)) {
                        newNotifications.push({
                            id: 'notif_' + Math.random().toString(36).substr(2, 9),
                            userId: currentUserId,
                            alertKey: alertKey,
                            type: p === 0 ? 'danger' : 'info',
                            title: p === 0 ? '★ 시험 D-Day ★' : '시험 일정 안내',
                            message: p === 0 
                                ? `오늘은 [${this.getCourseName(exam.courseId)}] '${exam.name}' 시험 당일입니다! (장소: ${exam.location}, 시간: ${exam.time})`
                                : `[${this.getCourseName(exam.courseId)}] '${exam.name}' 시험이 ${p}일 남았습니다.`,
                            date: CONFIG.SYSTEM_DATE,
                            read: false
                        });
                    }
                }
            });
        });

        if (newNotifications.length > 0) {
            this.state.notifications = [...newNotifications, ...this.state.notifications];
            this.saveState();
        }
    }

    updateNotificationHeader() {
        if (!this.state.currentUser) return;
        const currentUserId = this.state.currentUser.email;

        // Count unread
        const userNotifs = this.state.notifications.filter(n => n.userId === currentUserId);
        const unreadCount = userNotifs.filter(n => !n.read).length;

        // Badge
        const badge = document.getElementById('notification-badge');
        if (unreadCount > 0) {
            badge.textContent = unreadCount;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }

        // Dropdown List
        const listDiv = document.getElementById('notification-list');
        listDiv.innerHTML = '';

        if (userNotifs.length === 0) {
            listDiv.innerHTML = `<div class="text-center py-6 text-slate-500 text-xs">새로운 알림이 없습니다.</div>`;
            return;
        }

        userNotifs.forEach(notif => {
            const card = document.createElement('div');
            card.className = `p-3 rounded-lg flex items-start justify-between gap-3 text-xs border transition duration-150 ${notif.read ? 'bg-slate-900/20 border-slate-900/40 text-slate-400' : 'bg-slate-900 border-slate-800 text-white font-medium hover:border-slate-700'}`;
            
            // Icon choosing
            let iconClass = 'fa-solid fa-bell text-brand-400';
            if (notif.type === 'danger') iconClass = 'fa-solid fa-circle-exclamation text-rose-500';
            if (notif.type === 'warning') iconClass = 'fa-solid fa-triangle-exclamation text-amber-500';

            card.innerHTML = `
                <div class="flex items-start gap-2.5 cursor-pointer flex-1" onclick="app.markNotificationRead('${notif.id}')">
                    <i class="${iconClass} mt-0.5"></i>
                    <div>
                        <p class="font-bold mb-0.5">${notif.title}</p>
                        <p class="text-[11px] leading-relaxed">${notif.message}</p>
                        <span class="text-[9px] text-slate-500 block mt-1">${notif.date}</span>
                    </div>
                </div>
                ${!notif.read ? `
                    <button onclick="app.markNotificationRead('${notif.id}')" class="text-slate-500 hover:text-white transition duration-150 p-1" title="읽음으로 표시">
                        <i class="fa-solid fa-check"></i>
                    </button>
                ` : ''}
            `;
            listDiv.appendChild(card);
        });
    }

    markNotificationRead(notifId) {
        const notif = this.state.notifications.find(n => n.id === notifId);
        if (notif) {
            notif.read = true;
            this.saveState();
            this.updateNotificationHeader();
            // Re-render dashboard since it lists notifications
            if (window.location.hash === '#dashboard' || !window.location.hash) {
                this.renderDashboard();
            }
        }
    }

    markAllNotificationsRead() {
        if (!this.state.currentUser) return;
        const currentUserId = this.state.currentUser.email;

        this.state.notifications.forEach(n => {
            if (n.userId === currentUserId) {
                n.read = true;
            }
        });
        this.saveState();
        this.updateNotificationHeader();
        
        if (window.location.hash === '#dashboard' || !window.location.hash) {
            this.renderDashboard();
        }
    }

    getCourseName(courseId) {
        const c = this.state.courses.find(item => item.id === courseId);
        return c ? c.name : '알 수 없는 과목';
    }

    getDiffDays(targetDateStr, baseDateStr) {
        if (!targetDateStr) return 0;
        const targetOnly = targetDateStr.split('T')[0];
        const baseOnly = baseDateStr.split('T')[0];
        
        const targetDate = new Date(targetOnly + 'T00:00:00');
        const baseDateObj = new Date(baseOnly + 'T00:00:00');
        
        const diffTime = targetDate.getTime() - baseDateObj.getTime();
        return Math.round(diffTime / (1000 * 60 * 60 * 24));
    }

    // ================= GLOBAL SEARCH =================
    handleGlobalSearch(query) {
        // Redirect to calendar view or just trigger calendar search
        window.location.hash = '#calendar';
        setTimeout(() => {
            const calSearchInput = document.getElementById('calendar-search');
            if (calSearchInput) {
                calSearchInput.value = query;
                this.renderCalendar();
            }
        }, 100);
    }

    // ================= VIEW RENDERER: DASHBOARD =================
    renderDashboard() {
        if (!this.state.currentUser) return;
        
        // Welcome name
        document.getElementById('dashboard-welcome-name').textContent = this.state.currentUser.name;

        // Compute Statistics
        const coursesCount = this.state.courses.length;
        
        const ongoingAsg = this.state.assignments.filter(a => !a.completed);
        const completedAsg = this.state.assignments.filter(a => a.completed);
        
        // Exam D-Days (only showing today or in the future)
        const baseDate = new Date(CONFIG.SYSTEM_DATE + 'T00:00:00');
        const upcomingExams = this.state.exams.filter(e => {
            const examDate = new Date(e.date + 'T00:00:00');
            return examDate.getTime() >= baseDate.getTime();
        });

        document.getElementById('stat-courses').textContent = coursesCount;
        document.getElementById('stat-assignments').textContent = ongoingAsg.length;
        document.getElementById('stat-exams').textContent = upcomingExams.length;
        document.getElementById('stat-completed').textContent = completedAsg.length;

        // 1. 오늘의 일정 (Today's Schedule)
        const todayList = document.getElementById('dashboard-today-list');
        todayList.innerHTML = '';

        const todayAsg = this.state.assignments.filter(a => {
            if (a.completed) return false;
            return a.dueDate.startsWith(CONFIG.SYSTEM_DATE);
        });

        const todayExams = this.state.exams.filter(e => e.date === CONFIG.SYSTEM_DATE);

        if (todayAsg.length === 0 && todayExams.length === 0) {
            todayList.innerHTML = `
                <div class="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                    <i class="fa-solid fa-calendar-check text-slate-600 text-lg mb-2 block"></i>
                    오늘 예정된 과제 마감이나 시험이 없습니다.
                </div>
            `;
        } else {
            // Render today exams first
            todayExams.forEach(ex => {
                const item = document.createElement('div');
                item.className = 'p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-between gap-3 text-xs animate-pulse';
                item.innerHTML = `
                    <div class="flex items-center gap-2">
                        <span class="px-2 py-0.5 rounded-md bg-rose-500 text-[10px] text-white font-bold">시험 당일</span>
                        <div>
                            <span class="text-[10px] text-rose-400 font-semibold block">${this.getCourseName(ex.courseId)}</span>
                            <span class="font-bold text-white">${ex.name}</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-white text-xs">${ex.time}</p>
                        <p class="text-[10px] text-slate-400">${ex.location}</p>
                    </div>
                `;
                todayList.appendChild(item);
            });

            // Render today assignments
            todayAsg.forEach(asg => {
                const item = document.createElement('div');
                item.className = 'p-3 bg-brand-500/10 border border-brand-500/20 rounded-xl flex items-center justify-between gap-3 text-xs';
                const time = asg.dueDate.split('T')[1] || '';
                item.innerHTML = `
                    <div class="flex items-center gap-2">
                        <span class="px-2 py-0.5 rounded-md bg-brand-500 text-[10px] text-white font-bold">오늘 마감</span>
                        <div>
                            <span class="text-[10px] text-brand-400 font-semibold block">${this.getCourseName(asg.courseId)}</span>
                            <span class="font-bold text-white">${asg.name}</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-white text-xs">${time} 마감</p>
                        <button onclick="app.toggleAssignmentComplete('${asg.id}', true)" class="text-[10px] text-brand-400 hover:text-brand-300 font-bold mt-1 block">
                            완료 처리
                        </button>
                    </div>
                `;
                todayList.appendChild(item);
            });
        }

        // 2. 마감 임박 과제 (Upcoming Assignments, sorting by due date)
        const asgList = document.getElementById('dashboard-assignments-list');
        asgList.innerHTML = '';

        const ongoingSorted = [...ongoingAsg].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 4);

        if (ongoingSorted.length === 0) {
            asgList.innerHTML = `
                <div class="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                    진행 중인 과제가 없습니다.
                </div>
            `;
        } else {
            ongoingSorted.forEach(asg => {
                const item = document.createElement('div');
                
                const diffDays = this.getDiffDays(asg.dueDate, CONFIG.SYSTEM_DATE);
                
                let dayBadge = `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-900 border border-slate-800 text-slate-400">D-${diffDays}</span>`;
                if (diffDays === 0) dayBadge = `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-500 text-white animate-pulse">오늘 마감</span>`;
                if (diffDays === 1) dayBadge = `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500 text-white">내일 마감</span>`;
                
                const priorityLabels = { high: '상', medium: '중', low: '하' };
                const priorityColors = { high: 'bg-rose-500/10 text-rose-400 border-rose-500/20', medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20', low: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };

                item.className = `p-3 rounded-xl border border-slate-800 bg-slate-900/30 hover:border-slate-700 transition duration-150 flex items-center justify-between gap-3 text-xs priority-${asg.priority}`;
                item.innerHTML = `
                    <div class="flex items-center gap-3 overflow-hidden flex-1">
                        <div class="flex flex-col gap-1">
                            ${dayBadge}
                            <span class="px-1.5 py-0.5 rounded border ${priorityColors[asg.priority]} text-[9px] text-center font-bold">우선순위 ${priorityLabels[asg.priority]}</span>
                        </div>
                        <div class="overflow-hidden">
                            <span class="text-[10px] text-slate-400 block truncate font-medium">${this.getCourseName(asg.courseId)}</span>
                            <h5 class="font-bold text-white truncate text-xs">${asg.name}</h5>
                            <p class="text-[10px] text-slate-500 mt-0.5">${asg.dueDate.replace('T', ' ')} 제출</p>
                        </div>
                    </div>
                    <div>
                        <button onclick="app.toggleAssignmentComplete('${asg.id}', true)" class="w-8 h-8 rounded-full border border-slate-800 hover:border-brand-500 hover:bg-brand-500/10 text-slate-500 hover:text-brand-400 flex items-center justify-center transition duration-150" title="완료 처리">
                            <i class="fa-solid fa-check"></i>
                        </button>
                    </div>
                `;
                asgList.appendChild(item);
            });
        }

        // 3. 다가오는 시험 일정 (Upcoming Exams)
        const examList = document.getElementById('dashboard-exams-list');
        examList.innerHTML = '';

        const examsSorted = [...upcomingExams].sort((a, b) => new Date(a.date + 'T00:00:00') - new Date(b.date + 'T00:00:00')).slice(0, 3);

        if (examsSorted.length === 0) {
            examList.innerHTML = `
                <div class="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                    다가오는 시험 일정이 없습니다.
                </div>
            `;
        } else {
            examsSorted.forEach(ex => {
                const item = document.createElement('div');
                const diffDays = this.getDiffDays(ex.date, CONFIG.SYSTEM_DATE);

                let dayBadge = `<span class="px-2.5 py-1 rounded-lg text-xs font-black bg-slate-900 border border-slate-800 text-slate-300">D-${diffDays}</span>`;
                if (diffDays === 0) dayBadge = `<span class="px-2.5 py-1 rounded-lg text-xs font-black bg-rose-500 text-white animate-pulse">D-Day</span>`;

                item.className = 'p-3 rounded-xl border border-slate-800 bg-slate-900/30 flex items-center justify-between gap-3 text-xs';
                item.innerHTML = `
                    <div class="overflow-hidden flex-1">
                        <span class="text-[10px] text-rose-400 font-semibold block">${this.getCourseName(ex.courseId)}</span>
                        <h5 class="font-bold text-white truncate text-xs">${ex.name}</h5>
                        <p class="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                            <i class="fa-solid fa-clock"></i> ${ex.date} ${ex.time}
                        </p>
                        <p class="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                            <i class="fa-solid fa-location-dot"></i> ${ex.location}
                        </p>
                    </div>
                    <div class="text-right">
                        ${dayBadge}
                    </div>
                `;
                examList.appendChild(item);
            });
        }

        // 4. 최근 알림 5건 (Recent Notifications)
        const dashboardNotifs = document.getElementById('dashboard-notifications-list');
        dashboardNotifs.innerHTML = '';

        const currentUserId = this.state.currentUser.email;
        const recentNotifs = this.state.notifications
            .filter(n => n.userId === currentUserId)
            .slice(0, 5);

        if (recentNotifs.length === 0) {
            dashboardNotifs.innerHTML = `
                <div class="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                    표시할 알림이 없습니다.
                </div>
            `;
        } else {
            recentNotifs.forEach(notif => {
                const item = document.createElement('div');
                item.className = `p-2.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${notif.read ? 'bg-slate-900/10 border-slate-900 text-slate-500' : 'bg-slate-900/40 border-slate-800/80 text-slate-300 font-medium'}`;
                item.innerHTML = `
                    <div class="truncate flex-1">
                        <span class="font-bold block text-white text-xs">${notif.title}</span>
                        <span class="truncate block text-slate-400 mt-0.5">${notif.message}</span>
                    </div>
                    ${!notif.read ? `
                        <button onclick="app.markNotificationRead('${notif.id}')" class="text-slate-500 hover:text-white text-xs p-1" title="읽음 처리">
                            <i class="fa-solid fa-check"></i>
                        </button>
                    ` : ''}
                `;
                dashboardNotifs.appendChild(item);
            });
        }
    }

    // ================= VIEW RENDERER: COURSES =================
    renderCourses() {
        const grid = document.getElementById('courses-grid');
        grid.innerHTML = '';

        if (this.state.courses.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12 glass-card border border-slate-800 rounded-2xl text-slate-500">
                    <i class="fa-solid fa-book-open text-3xl mb-3 text-slate-700"></i>
                    <p class="text-sm">등록된 과목이 없습니다. 새 과목을 추가해 주세요.</p>
                </div>
            `;
            return;
        }

        this.state.courses.forEach(course => {
            // Get stats for this course
            const asgs = this.state.assignments.filter(a => a.courseId === course.id);
            const ongoingCount = asgs.filter(a => !a.completed).length;
            const completedCount = asgs.filter(a => a.completed).length;
            
            const baseDate = new Date(CONFIG.SYSTEM_DATE + 'T00:00:00');
            const examsCount = this.state.exams.filter(e => {
                const examDate = new Date(e.date + 'T00:00:00');
                return e.courseId === course.id && examDate.getTime() >= baseDate.getTime();
            }).length;

            const card = document.createElement('div');
            card.className = 'glass-card border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-brand-500/40 hover:shadow-xl hover:shadow-brand-500/5 transition duration-200';
            card.innerHTML = `
                <div class="flex items-start justify-between">
                    <div>
                        <span class="px-2 py-0.5 bg-slate-900 border border-slate-800 text-[10px] font-bold text-slate-400 rounded-md">수강 중</span>
                        <h4 class="text-base font-bold text-white mt-1.5 leading-snug">${course.name}</h4>
                    </div>
                    <div class="flex items-center gap-1">
                        <button onclick="app.showEditCourseModal('${course.id}')" class="p-2 text-slate-500 hover:text-white rounded-lg hover:bg-slate-900 transition duration-150" title="과목 수정">
                            <i class="fa-solid fa-pen text-xs"></i>
                        </button>
                        <button onclick="app.deleteCourse('${course.id}')" class="p-2 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-900 transition duration-150" title="과목 삭제">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                </div>

                <div class="space-y-1.5 text-xs text-slate-400 border-t border-b border-slate-850 py-3">
                    <p class="flex items-center gap-2">
                        <i class="fa-solid fa-user-tie text-[10px] w-4 text-slate-500"></i> 교수: <span class="text-white">${course.professor}</span>
                    </p>
                    <p class="flex items-center gap-2">
                        <i class="fa-solid fa-location-dot text-[10px] w-4 text-slate-500"></i> 강의실: <span class="text-white">${course.classroom}</span>
                    </p>
                </div>

                <div class="flex items-center justify-between text-[11px] gap-2 pt-1">
                    <span class="text-slate-400">학업 상태 요약:</span>
                    <div class="flex items-center gap-1.5 font-outfit">
                        <span class="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20" title="진행 중 과제">과제 ${ongoingCount}</span>
                        <span class="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20" title="예정된 시험">시험 ${examsCount}</span>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    // ================= VIEW RENDERER: ASSIGNMENTS =================
    renderAssignments() {
        const filterCourse = document.getElementById('assignment-filter-course').value;
        const sortBy = document.getElementById('assignment-sort').value;
        const searchQuery = document.getElementById('assignment-search').value.toLowerCase().trim();

        // 1. Fill course filter options dynamically
        const courseSelect = document.getElementById('assignment-filter-course');
        const prevValue = courseSelect.value;
        courseSelect.innerHTML = '<option value="all">전체 과목</option>';
        this.state.courses.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.name;
            if (c.id === prevValue) opt.selected = true;
            courseSelect.appendChild(opt);
        });

        // 2. Filter list
        let filtered = this.state.assignments.filter(asg => {
            // Course match
            if (filterCourse !== 'all' && asg.courseId !== filterCourse) return false;
            // Search text match
            if (searchQuery) {
                const matchName = asg.name.toLowerCase().includes(searchQuery);
                const matchDesc = asg.description.toLowerCase().includes(searchQuery);
                const matchCourse = this.getCourseName(asg.courseId).toLowerCase().includes(searchQuery);
                if (!matchName && !matchDesc && !matchCourse) return false;
            }
            return true;
        });

        // 3. Sort list
        if (sortBy === 'due-asc') {
            filtered.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
        } else if (sortBy === 'due-desc') {
            filtered.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));
        } else if (sortBy === 'priority-desc') {
            const rank = { high: 3, medium: 2, low: 1 };
            filtered.sort((a, b) => rank[b.priority] - rank[a.priority]);
        } else if (sortBy === 'created-desc') {
            // Simulated reverse ID ordering as creation
            filtered.sort((a, b) => b.id.localeCompare(a.id));
        }

        // 4. Split and Render
        const ongoingList = document.getElementById('assignments-ongoing-list');
        const completedList = document.getElementById('assignments-completed-list');

        ongoingList.innerHTML = '';
        completedList.innerHTML = '';

        const ongoing = filtered.filter(a => !a.completed);
        const completed = filtered.filter(a => a.completed);

        document.getElementById('count-ongoing').textContent = ongoing.length;
        document.getElementById('count-completed').textContent = completed.length;

        const baseDate = new Date(CONFIG.SYSTEM_DATE + 'T00:00:00');

        // Render Ongoing
        if (ongoing.length === 0) {
            ongoingList.innerHTML = `
                <div class="text-center py-12 glass-card border border-slate-800 rounded-2xl text-slate-500">
                    <i class="fa-solid fa-circle-check text-3xl mb-3 text-slate-700"></i>
                    <p class="text-sm">진행 중인 과제가 없습니다.</p>
                </div>
            `;
        } else {
            ongoing.forEach(asg => {
                const diffDays = this.getDiffDays(asg.dueDate, CONFIG.SYSTEM_DATE);
                
                let dayBadge = `<span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-900 border border-slate-800 text-slate-400">D-${diffDays}</span>`;
                if (diffDays === 0) dayBadge = `<span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500 text-white animate-pulse">D-Day (오늘 마감)</span>`;
                if (diffDays === 1) dayBadge = `<span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500 text-white">내일 마감</span>`;
                if (diffDays < 0) dayBadge = `<span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-950 text-rose-500">마감 기한 지남 (D+${Math.abs(diffDays)})</span>`;

                const priorityLabels = { high: '상', medium: '중', low: '하' };
                const priorityColors = { high: 'bg-rose-500/10 text-rose-400 border-rose-500/20', medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20', low: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };

                const card = document.createElement('div');
                card.className = `glass-card border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition duration-150 flex flex-col justify-between gap-4 priority-${asg.priority}`;
                card.innerHTML = `
                    <div class="flex items-start justify-between gap-3">
                        <div class="flex items-start gap-3">
                            <!-- Toggle Button -->
                            <button onclick="app.toggleAssignmentComplete('${asg.id}', true)" class="mt-0.5 w-6 h-6 rounded-lg border border-slate-800 hover:border-brand-500 hover:bg-brand-500/10 text-slate-800 hover:text-brand-500 flex items-center justify-center transition duration-150">
                                <i class="fa-solid fa-check text-xs"></i>
                            </button>
                            <div>
                                <span class="text-[10px] text-brand-400 font-semibold block">${this.getCourseName(asg.courseId)}</span>
                                <h4 class="text-sm font-bold text-white mt-0.5 leading-snug">${asg.name}</h4>
                                <p class="text-xs text-slate-400 mt-2 leading-relaxed whitespace-pre-wrap">${asg.description}</p>
                            </div>
                        </div>
                        <div class="flex flex-col items-end gap-1.5">
                            <div class="flex items-center gap-1">
                                <button onclick="app.showEditAssignmentModal('${asg.id}')" class="p-1.5 text-slate-500 hover:text-white rounded hover:bg-slate-900 transition duration-150">
                                    <i class="fa-solid fa-pen text-[10px]"></i>
                                </button>
                                <button onclick="app.deleteAssignment('${asg.id}')" class="p-1.5 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-900 transition duration-150">
                                    <i class="fa-solid fa-trash-can text-[10px]"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="flex flex-wrap items-center justify-between border-t border-slate-850 pt-3 text-xs gap-3">
                        <span class="text-slate-500 flex items-center gap-1"><i class="fa-solid fa-calendar-check"></i> 마감: <span class="text-slate-300 font-medium">${asg.dueDate.replace('T', ' ')}</span></span>
                        <div class="flex items-center gap-1.5">
                            <span class="px-2 py-0.5 rounded border text-[10px] font-bold ${priorityColors[asg.priority]}">우선순위 ${priorityLabels[asg.priority]}</span>
                            ${dayBadge}
                        </div>
                    </div>
                `;
                ongoingList.appendChild(card);
            });
        }

        // Render Completed
        if (completed.length === 0) {
            completedList.innerHTML = `
                <div class="text-center py-8 text-slate-600 text-xs border border-dashed border-slate-850 rounded-xl">
                    완료한 과제가 없습니다.
                </div>
            `;
        } else {
            completed.forEach(asg => {
                const card = document.createElement('div');
                card.className = 'p-3 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center justify-between gap-3 text-xs';
                card.innerHTML = `
                    <div class="flex items-start gap-2.5 overflow-hidden flex-1">
                        <button onclick="app.toggleAssignmentComplete('${asg.id}', false)" class="mt-0.5 w-5 h-5 rounded bg-emerald-500/10 hover:bg-slate-900 text-emerald-400 hover:text-slate-500 border border-emerald-500/20 hover:border-slate-800 flex items-center justify-center transition duration-150">
                            <i class="fa-solid fa-check text-[10px]"></i>
                        </button>
                        <div class="overflow-hidden">
                            <span class="text-[9px] text-slate-500 font-semibold block truncate">${this.getCourseName(asg.courseId)}</span>
                            <h5 class="font-bold text-slate-400 truncate line-through mt-0.5">${asg.name}</h5>
                            <span class="text-[9px] text-emerald-500 font-semibold block mt-0.5"><i class="fa-solid fa-circle-check"></i> 완료됨</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-1">
                        <button onclick="app.deleteAssignment('${asg.id}')" class="p-1 text-slate-600 hover:text-rose-450 rounded hover:bg-slate-900 transition duration-150">
                            <i class="fa-solid fa-trash-can text-[10px]"></i>
                        </button>
                    </div>
                `;
                completedList.appendChild(card);
            });
        }
    }

    toggleAssignmentComplete(asgId, isComplete) {
        const asg = this.state.assignments.find(a => a.id === asgId);
        if (asg) {
            asg.completed = isComplete;
            this.saveState();
            
            // Re-render
            const hash = window.location.hash || '#dashboard';
            this.renderView(hash.replace('#', ''));
        }
    }

    // ================= VIEW RENDERER: EXAMS =================
    renderExams() {
        const timeline = document.getElementById('exams-timeline');
        timeline.innerHTML = '';

        if (this.state.exams.length === 0) {
            timeline.innerHTML = `
                <div class="text-center py-12 glass-card border border-slate-800 rounded-2xl text-slate-500">
                    <i class="fa-solid fa-calendar-check text-3xl mb-3 text-slate-700"></i>
                    <p class="text-sm">등록된 시험 일정이 없습니다. 일정을 작성하세요.</p>
                </div>
            `;
            return;
        }

        // Sort exams chronologically
        const baseDate = new Date(CONFIG.SYSTEM_DATE + 'T00:00:00');
        const sortedExams = [...this.state.exams].sort((a, b) => new Date(a.date + 'T00:00:00') - new Date(b.date + 'T00:00:00'));

        sortedExams.forEach(ex => {
            const diffDays = this.getDiffDays(ex.date, CONFIG.SYSTEM_DATE);
            
            let dayText = `D-${diffDays}`;
            let badgeClass = 'bg-slate-900 border border-slate-800 text-slate-300';
            if (diffDays === 0) {
                dayText = 'D-Day';
                badgeClass = 'bg-rose-500 text-white font-extrabold animate-pulse shadow-lg shadow-rose-500/20';
            } else if (diffDays === 1) {
                dayText = 'D-1';
                badgeClass = 'bg-amber-500 text-white font-bold';
            } else if (diffDays < 0) {
                dayText = `종료 (D+${Math.abs(diffDays)})`;
                badgeClass = 'bg-slate-950 text-slate-500 border border-slate-900';
            }

            const item = document.createElement('div');
            item.className = 'glass-card border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition duration-150 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4';
            item.innerHTML = `
                <div class="flex items-center gap-4 flex-1 overflow-hidden">
                    <!-- Date badge -->
                    <div class="flex flex-col items-center justify-center p-3 w-16 h-16 rounded-xl bg-slate-900 border border-slate-850 shrink-0">
                        <span class="text-[10px] text-slate-500 font-semibold uppercase">${ex.date.split('-')[1]}월</span>
                        <span class="text-xl font-bold font-outfit text-white">${ex.date.split('-')[2]}</span>
                    </div>

                    <div class="overflow-hidden">
                        <span class="text-[10px] text-rose-400 font-semibold block">${this.getCourseName(ex.courseId)}</span>
                        <h4 class="text-sm font-bold text-white truncate">${ex.name}</h4>
                        
                        <div class="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-400">
                            <span class="flex items-center gap-1.5"><i class="fa-solid fa-clock text-[10px] text-slate-500"></i> 시간: <span class="text-slate-350 font-medium">${ex.time}</span></span>
                            <span class="flex items-center gap-1.5"><i class="fa-solid fa-location-dot text-[10px] text-slate-500"></i> 장소: <span class="text-slate-350 font-medium">${ex.location}</span></span>
                        </div>
                    </div>
                </div>

                <div class="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto border-t sm:border-t-0 border-slate-850 pt-3 sm:pt-0">
                    <span class="px-3 py-1.5 rounded-lg text-xs font-black font-outfit ${badgeClass}">${dayText}</span>
                    <div class="flex items-center gap-1">
                        <button onclick="app.showEditExamModal('${ex.id}')" class="p-2 text-slate-500 hover:text-white rounded-lg hover:bg-slate-900 transition duration-150">
                            <i class="fa-solid fa-pen text-xs"></i>
                        </button>
                        <button onclick="app.deleteExam('${ex.id}')" class="p-2 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-900 transition duration-150">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                </div>
            `;
            timeline.appendChild(item);
        });
    }

    // ================= VIEW RENDERER: CALENDAR =================
    setCalendarViewMode(mode) {
        this.calendarViewMode = mode;
        
        // Update menu buttons visual
        const modes = ['monthly', 'weekly', 'daily'];
        modes.forEach(m => {
            const btn = document.getElementById(`btn-calendar-${m}`);
            if (m === mode) {
                btn.className = 'px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 text-white transition-all duration-150';
            } else {
                btn.className = 'px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-400 hover:text-white transition-all duration-150';
            }
        });

        this.renderCalendar();
    }

    navigateCalendar(dir) {
        if (dir === 0) {
            // Today
            this.calendarDate = new Date(CONFIG.SYSTEM_DATETIME);
        } else {
            // Add or subtract depending on view mode
            if (this.calendarViewMode === 'monthly') {
                this.calendarDate.setMonth(this.calendarDate.getMonth() + dir);
            } else if (this.calendarViewMode === 'weekly') {
                this.calendarDate.setDate(this.calendarDate.getDate() + (dir * 7));
            } else if (this.calendarViewMode === 'daily') {
                this.calendarDate.setDate(this.calendarDate.getDate() + dir);
            }
        }
        this.renderCalendar();
    }

    renderCalendar() {
        const renderArea = document.getElementById('calendar-render-area');
        renderArea.innerHTML = '';

        // Header Title text
        const calTitle = document.getElementById('calendar-title');
        const monthsKor = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
        
        const year = this.calendarDate.getFullYear();
        const month = this.calendarDate.getMonth();
        
        if (this.calendarViewMode === 'monthly') {
            calTitle.textContent = `${year}년 ${monthsKor[month]}`;
            this.renderMonthlyCalendar(renderArea, year, month);
        } else if (this.calendarViewMode === 'weekly') {
            const startOfWeek = new Date(this.calendarDate);
            const day = startOfWeek.getDay();
            startOfWeek.setDate(startOfWeek.getDate() - day); // shift to Sunday
            
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(endOfWeek.getDate() + 6);
            
            calTitle.textContent = `${startOfWeek.getFullYear()}년 ${startOfWeek.getMonth()+1}월 ${startOfWeek.getDate()}일 ~ ${endOfWeek.getMonth()+1}월 ${endOfWeek.getDate()}일`;
            this.renderWeeklyCalendar(renderArea, startOfWeek);
        } else if (this.calendarViewMode === 'daily') {
            calTitle.textContent = `${year}년 ${monthsKor[month]} ${this.calendarDate.getDate()}일`;
            this.renderDailyCalendar(renderArea);
        }
    }

    getCalendarSchedules(dateStr) {
        const typeFilter = document.querySelector('input[name="calendar-type-filter"]:checked').value;
        const searchQuery = document.getElementById('calendar-search').value.toLowerCase().trim();

        const matchSearch = (name, desc, cId) => {
            if (!searchQuery) return true;
            return name.toLowerCase().includes(searchQuery) || 
                   desc.toLowerCase().includes(searchQuery) ||
                   this.getCourseName(cId).toLowerCase().includes(searchQuery);
        };

        const result = [];

        // Scan assignments
        if (typeFilter === 'all' || typeFilter === 'assignments') {
            this.state.assignments.forEach(asg => {
                if (asg.dueDate.startsWith(dateStr) && matchSearch(asg.name, asg.description, asg.courseId)) {
                    result.push({
                        type: 'assignment',
                        id: asg.id,
                        name: asg.name,
                        courseId: asg.courseId,
                        dueDate: asg.dueDate,
                        priority: asg.priority,
                        completed: asg.completed
                    });
                }
            });
        }

        // Scan exams
        if (typeFilter === 'all' || typeFilter === 'exams') {
            this.state.exams.forEach(ex => {
                if (ex.date === dateStr && matchSearch(ex.name, ex.location, ex.courseId)) {
                    result.push({
                        type: 'exam',
                        id: ex.id,
                        name: ex.name,
                        courseId: ex.courseId,
                        time: ex.time,
                        location: ex.location
                    });
                }
            });
        }

        return result;
    }

    renderMonthlyCalendar(container, year, month) {
        // Create table grid
        const wrapper = document.createElement('div');
        wrapper.className = 'w-full';

        // Weekday headers
        const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
        const headerRow = document.createElement('div');
        headerRow.className = 'grid grid-cols-7 text-center border-b border-slate-800 pb-2 mb-2 text-xs font-semibold text-slate-400';
        weekdays.forEach((day, index) => {
            const h = document.createElement('div');
            h.textContent = day;
            if (index === 0) h.className = 'text-rose-500';
            if (index === 6) h.className = 'text-blue-500';
            headerRow.appendChild(h);
        });
        wrapper.appendChild(headerRow);

        // Days Grid
        const grid = document.createElement('div');
        grid.className = 'calendar-grid border border-slate-850 rounded-xl overflow-hidden';

        // Month boundary math
        const firstDayIndex = new Date(year, month, 1).getDay();
        const totalDays = new Date(year, month + 1, 0).getDate();
        const prevMonthTotalDays = new Date(year, month, 0).getDate();

        // Total grid cells needed (multiple of 7)
        const totalCells = Math.ceil((firstDayIndex + totalDays) / 7) * 7;

        for (let i = 0; i < totalCells; i++) {
            const cell = document.createElement('div');
            let cellDate = new Date();
            let isCurrentMonth = true;
            let dayNum = 0;

            if (i < firstDayIndex) {
                // Prev month padding
                isCurrentMonth = false;
                dayNum = prevMonthTotalDays - firstDayIndex + i + 1;
                cellDate = new Date(year, month - 1, dayNum);
            } else if (i >= firstDayIndex + totalDays) {
                // Next month padding
                isCurrentMonth = false;
                dayNum = i - firstDayIndex - totalDays + 1;
                cellDate = new Date(year, month + 1, dayNum);
            } else {
                // Current month
                dayNum = i - firstDayIndex + 1;
                cellDate = new Date(year, month, dayNum);
            }

            // ISO date string format
            const yyyy = cellDate.getFullYear();
            const mm = String(cellDate.getMonth() + 1).padStart(2, '0');
            const dd = String(cellDate.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}-${mm}-${dd}`;

            cell.className = 'calendar-cell p-2 flex flex-col justify-between cursor-pointer border border-slate-900/30';
            if (!isCurrentMonth) cell.classList.add('other-month');
            
            // Check if today
            if (dateStr === CONFIG.SYSTEM_DATE) {
                cell.classList.add('today-cell');
            }

            // Day number label
            const numLabel = document.createElement('span');
            numLabel.className = 'text-xs font-bold font-outfit';
            numLabel.textContent = dayNum;
            
            // Text color based on day of week
            const cellDayOfWeek = cellDate.getDay();
            if (isCurrentMonth) {
                if (cellDayOfWeek === 0) numLabel.classList.add('text-rose-500');
                else if (cellDayOfWeek === 6) numLabel.classList.add('text-blue-500');
                else numLabel.classList.add('text-slate-300');
            } else {
                numLabel.classList.add('text-slate-650');
            }
            
            cell.appendChild(numLabel);

            // Fetch schedules
            const schedules = this.getCalendarSchedules(dateStr);
            const eventsContainer = document.createElement('div');
            eventsContainer.className = 'space-y-1 mt-1 flex-1 overflow-y-auto max-h-[80px]';

            schedules.forEach(item => {
                const el = document.createElement('div');
                if (item.type === 'assignment') {
                    el.className = `text-[9px] px-1.5 py-0.5 rounded truncate leading-tight flex items-center gap-1 border ${item.completed ? 'bg-emerald-950/20 border-emerald-900/40 text-emerald-500 line-through' : 'bg-blue-500/10 border-blue-500/25 text-blue-400 font-semibold'}`;
                    el.innerHTML = `<i class="fa-solid fa-file-signature text-[8px]"></i> <span>${item.name}</span>`;
                } else {
                    el.className = 'text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/25 text-rose-400 font-bold truncate leading-tight flex items-center gap-1';
                    el.innerHTML = `<i class="fa-solid fa-graduation-cap text-[8px]"></i> <span>${item.name}</span>`;
                }
                eventsContainer.appendChild(el);
            });

            cell.appendChild(eventsContainer);

            // Bind click to open detailed modal
            cell.addEventListener('click', () => this.showDayDetailsModal(dateStr, schedules));

            grid.appendChild(cell);
        }

        wrapper.appendChild(grid);
        container.appendChild(wrapper);
    }

    renderWeeklyCalendar(container, startOfWeek) {
        const wrapper = document.createElement('div');
        wrapper.className = 'w-full';

        const weekdays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
        
        // Days loop
        const days = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            days.push(date);
        }

        // Layout: Grid with 7 vertical columns
        const grid = document.createElement('div');
        grid.className = 'grid grid-cols-1 md:grid-cols-7 gap-4 border border-slate-800 rounded-xl p-4 bg-slate-900/10';

        days.forEach((date, index) => {
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}-${mm}-${dd}`;

            const schedules = this.getCalendarSchedules(dateStr);

            const col = document.createElement('div');
            col.className = `p-4 rounded-xl border flex flex-col min-h-[300px] cursor-pointer hover:border-slate-700 transition duration-150 ${dateStr === CONFIG.SYSTEM_DATE ? 'bg-brand-500/5 border-brand-500/30' : 'bg-slate-900/40 border-slate-850'}`;
            col.addEventListener('click', () => this.showDayDetailsModal(dateStr, schedules));

            // Col Header
            const colHeader = document.createElement('div');
            colHeader.className = 'border-b border-slate-800 pb-2 mb-3 flex justify-between items-baseline';
            
            let labelClass = 'text-xs font-bold text-slate-400';
            if (index === 0) labelClass = 'text-xs font-bold text-rose-500';
            if (index === 6) labelClass = 'text-xs font-bold text-blue-500';

            colHeader.innerHTML = `
                <span class="${labelClass}">${weekdays[index]}</span>
                <span class="text-sm font-extrabold text-white font-outfit">${date.getDate()}</span>
            `;
            col.appendChild(colHeader);

            // Events List
            const eventsList = document.createElement('div');
            eventsList.className = 'space-y-2.5 flex-1 overflow-y-auto';

            if (schedules.length === 0) {
                eventsList.innerHTML = `<div class="text-slate-600 text-[10px] text-center pt-8">일정이 없습니다.</div>`;
            } else {
                schedules.forEach(item => {
                    const el = document.createElement('div');
                    if (item.type === 'assignment') {
                        el.className = `p-2 rounded-lg border text-[10px] ${item.completed ? 'bg-emerald-950/20 border-emerald-900/20 text-slate-500 line-through' : 'bg-blue-500/10 border-blue-500/20 text-blue-400 font-semibold'}`;
                        el.innerHTML = `
                            <p class="font-bold mb-0.5 truncate">${item.name}</p>
                            <p class="text-[9px] text-slate-400 truncate">${this.getCourseName(item.courseId)}</p>
                        `;
                    } else {
                        el.className = 'p-2 rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-400 font-bold text-[10px]';
                        el.innerHTML = `
                            <p class="font-bold mb-0.5 truncate">${item.name}</p>
                            <p class="text-[9px] text-slate-350 truncate">${item.time || ''} / ${item.location || ''}</p>
                        `;
                    }
                    eventsList.appendChild(el);
                });
            }

            col.appendChild(eventsList);
            grid.appendChild(col);
        });

        wrapper.appendChild(grid);
        container.appendChild(wrapper);
    }

    renderDailyCalendar(container) {
        const yyyy = this.calendarDate.getFullYear();
        const mm = String(this.calendarDate.getMonth() + 1).padStart(2, '0');
        const dd = String(this.calendarDate.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;

        const schedules = this.getCalendarSchedules(dateStr);

        const wrapper = document.createElement('div');
        wrapper.className = 'max-w-xl mx-auto space-y-4';

        if (schedules.length === 0) {
            wrapper.innerHTML = `
                <div class="text-center py-16 border border-dashed border-slate-800 rounded-2xl text-slate-500">
                    <i class="fa-solid fa-calendar-day text-3xl mb-3 text-slate-700"></i>
                    <p class="text-sm">선택한 날짜에 예정된 학업 일정이 없습니다.</p>
                </div>
            `;
        } else {
            schedules.forEach(item => {
                const card = document.createElement('div');
                if (item.type === 'assignment') {
                    card.className = `p-4 rounded-xl border flex items-center justify-between gap-4 ${item.completed ? 'bg-emerald-950/10 border-emerald-900/30 text-slate-400' : 'bg-slate-900/60 border-slate-800 text-white'}`;
                    const time = item.dueDate.split('T')[1] || '';
                    card.innerHTML = `
                        <div class="flex items-start gap-3">
                            <button onclick="app.toggleAssignmentComplete('${item.id}', ${!item.completed})" class="mt-1 w-5 h-5 rounded border border-slate-800 flex items-center justify-center text-emerald-500">
                                ${item.completed ? '<i class="fa-solid fa-check text-xs"></i>' : ''}
                            </button>
                            <div>
                                <span class="text-[10px] text-blue-400 font-semibold block">${this.getCourseName(item.courseId)}</span>
                                <h5 class="font-bold text-sm ${item.completed ? 'line-through text-slate-500' : ''}">${item.name}</h5>
                                <span class="text-[10px] text-slate-500 block mt-1"><i class="fa-solid fa-clock"></i> ${time} 마감</span>
                            </div>
                        </div>
                        <span class="px-2 py-0.5 rounded border border-blue-500/25 bg-blue-500/10 text-blue-400 text-[10px] font-bold">과제</span>
                    `;
                } else {
                    card.className = 'p-4 rounded-xl border border-slate-800 bg-slate-900/60 text-white flex items-center justify-between gap-4';
                    card.innerHTML = `
                        <div>
                            <span class="text-[10px] text-rose-400 font-semibold block">${this.getCourseName(item.courseId)}</span>
                            <h5 class="font-bold text-sm text-white">${item.name}</h5>
                            <div class="flex gap-3 text-[10px] text-slate-400 mt-1">
                                <span><i class="fa-solid fa-clock"></i> ${item.time}</span>
                                <span><i class="fa-solid fa-location-dot"></i> ${item.location}</span>
                            </div>
                        </div>
                        <span class="px-2 py-0.5 rounded border border-rose-500/25 bg-rose-500/10 text-rose-400 text-[10px] font-bold">시험</span>
                    `;
                }
                wrapper.appendChild(card);
            });
        }

        container.appendChild(wrapper);
    }

    showDayDetailsModal(dateStr, schedules) {
        const title = `${dateStr} 일정 상세`;
        let bodyHtml = `<div class="space-y-4">`;

        if (schedules.length === 0) {
            bodyHtml += `<p class="text-sm text-slate-400 text-center py-6">일정이 등록되어 있지 않습니다.</p>`;
        } else {
            schedules.forEach(item => {
                if (item.type === 'assignment') {
                    const time = item.dueDate.split('T')[1] || '';
                    bodyHtml += `
                        <div class="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs">
                            <div>
                                <span class="text-[10px] text-blue-400 font-bold block">${this.getCourseName(item.courseId)}</span>
                                <h5 class="font-bold text-white ${item.completed ? 'line-through text-slate-500' : ''}">${item.name}</h5>
                                <span class="text-[10px] text-slate-500 mt-1 block">제출 기한: ${time}</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <button onclick="app.toggleAssignmentComplete('${item.id}', ${!item.completed}); app.closeModal();" class="px-2 py-1 border border-slate-800 hover:border-brand-500 text-slate-400 hover:text-white rounded text-[10px] font-semibold transition">
                                    ${item.completed ? '미완료 변경' : '과제 완료'}
                                </button>
                            </div>
                        </div>
                    `;
                } else {
                    bodyHtml += `
                        <div class="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs">
                            <div>
                                <span class="text-[10px] text-rose-400 font-bold block">${this.getCourseName(item.courseId)}</span>
                                <h5 class="font-bold text-white">${item.name}</h5>
                                <span class="text-[10px] text-slate-500 mt-1 block">시간: ${item.time} | 장소: ${item.location}</span>
                            </div>
                            <span class="px-2 py-0.5 rounded border border-rose-500/20 bg-rose-500/5 text-rose-400 text-[9px] font-bold">시험</span>
                        </div>
                    `;
                }
            });
        }

        // Add Quick Action Buttons inside modal
        bodyHtml += `
            <div class="flex gap-2 pt-2 border-t border-slate-800">
                <button onclick="app.showAddAssignmentModal('${dateStr}');" class="flex-1 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/20 hover:border-blue-500/30 rounded-xl text-xs font-semibold transition">
                    <i class="fa-solid fa-plus mr-1"></i> 과제 등록
                </button>
                <button onclick="app.showAddExamModal('${dateStr}');" class="flex-1 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-500/20 hover:border-rose-500/30 rounded-xl text-xs font-semibold transition">
                    <i class="fa-solid fa-plus mr-1"></i> 시험 등록
                </button>
            </div>
        </div>`;

        this.showModal(title, bodyHtml);
    }

    // ================= VIEW RENDERER: PROFILE =================
    renderProfile() {
        if (!this.state.currentUser) return;
        
        document.getElementById('profile-card-name').textContent = this.state.currentUser.name;
        document.getElementById('profile-card-sid').textContent = `학번: ${this.state.currentUser.sid}`;
        document.getElementById('profile-card-email').textContent = this.state.currentUser.email;
        document.getElementById('profile-card-avatar').textContent = this.state.currentUser.name[0];

        document.getElementById('profile-name').value = this.state.currentUser.name;
        document.getElementById('profile-sid').value = this.state.currentUser.sid;
        document.getElementById('profile-email').value = this.state.currentUser.email;

        // Hide alerts
        document.getElementById('profile-success').classList.add('hidden');
        document.getElementById('profile-error').classList.add('hidden');
    }

    // ================= MODAL CONTROLLER =================
    showModal(title, bodyHtml) {
        const overlay = document.getElementById('modal-overlay');
        const mTitle = document.getElementById('modal-title');
        const mBody = document.getElementById('modal-body');

        mTitle.textContent = title;
        mBody.innerHTML = bodyHtml;

        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
        
        // Add zoom scaling effect
        setTimeout(() => {
            document.getElementById('modal-content').classList.remove('scale-95');
            document.getElementById('modal-content').classList.add('scale-100');
        }, 10);
    }

    closeModal() {
        const overlay = document.getElementById('modal-overlay');
        document.getElementById('modal-content').classList.add('scale-95');
        document.getElementById('modal-content').classList.remove('scale-100');

        setTimeout(() => {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }, 150);
    }

    // ================= CRUD FORMS: COURSE =================
    showAddCourseModal() {
        const formHtml = `
            <form id="form-course-crud" class="space-y-4" onsubmit="app.handleCourseSubmit(event)">
                <input type="hidden" id="course-form-id" value="">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">과목명</label>
                    <input type="text" id="course-form-name" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="예: 소프트웨어 프로그래밍">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">담당 교수</label>
                    <input type="text" id="course-form-professor" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="예: 김민준 교수">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">강의실</label>
                    <input type="text" id="course-form-classroom" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="예: 정보공학관 201호">
                </div>
                <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 border border-slate-800 hover:bg-slate-900 text-slate-400 rounded-xl text-xs font-semibold transition">취소</button>
                    <button type="submit" class="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold transition">등록 완료</button>
                </div>
            </form>
        `;
        this.showModal('새 과목 등록', formHtml);
    }

    showEditCourseModal(courseId) {
        const c = this.state.courses.find(item => item.id === courseId);
        if (!c) return;

        const formHtml = `
            <form id="form-course-crud" class="space-y-4" onsubmit="app.handleCourseSubmit(event)">
                <input type="hidden" id="course-form-id" value="${c.id}">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">과목명</label>
                    <input type="text" id="course-form-name" value="${c.name}" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">담당 교수</label>
                    <input type="text" id="course-form-professor" value="${c.professor}" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">강의실</label>
                    <input type="text" id="course-form-classroom" value="${c.classroom}" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm">
                </div>
                <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 border border-slate-800 hover:bg-slate-900 text-slate-400 rounded-xl text-xs font-semibold transition">취소</button>
                    <button type="submit" class="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold transition">수정 완료</button>
                </div>
            </form>
        `;
        this.showModal('과목 수정', formHtml);
    }

    handleCourseSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('course-form-id').value;
        const name = document.getElementById('course-form-name').value.trim();
        const professor = document.getElementById('course-form-professor').value.trim();
        const classroom = document.getElementById('course-form-classroom').value.trim();

        if (id) {
            // Update
            const index = this.state.courses.findIndex(c => c.id === id);
            if (index !== -1) {
                this.state.courses[index] = { id, name, professor, classroom };
            }
        } else {
            // Create
            const newId = 'c_' + Math.random().toString(36).substr(2, 9);
            this.state.courses.push({ id: newId, name, professor, classroom });
        }

        this.saveState();
        this.closeModal();
        this.renderCourses();
        this.runNotificationEngine();
    }

    deleteCourse(courseId) {
        const c = this.state.courses.find(item => item.id === courseId);
        if (!c) return;

        const confirmText = `정말로 '${c.name}' 과목을 삭제하시겠습니까?\n\n※ 주의: 이 과목을 삭제하면 관련된 모든 과제 및 시험 일정도 함께 삭제됩니다.`;
        if (confirm(confirmText)) {
            // 1. Delete course
            this.state.courses = this.state.courses.filter(item => item.id !== courseId);
            
            // 2. Cascade delete assignments & exams
            this.state.assignments = this.state.assignments.filter(item => item.courseId !== courseId);
            this.state.exams = this.state.exams.filter(item => item.courseId !== courseId);
            
            this.saveState();
            this.renderCourses();
            this.runNotificationEngine();
        }
    }

    // ================= CRUD FORMS: ASSIGNMENT =================
    showAddAssignmentModal(presetDate = '') {
        let options = '';
        this.state.courses.forEach(c => {
            options += `<option value="${c.id}">${c.name}</option>`;
        });

        // Date input formatting if preset date is available
        const defaultDue = presetDate ? `${presetDate}T23:59` : '2026-06-12T18:00';

        const formHtml = `
            <form id="form-asg-crud" class="space-y-4" onsubmit="app.handleAssignmentSubmit(event)">
                <input type="hidden" id="asg-form-id" value="">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">연관 과목</label>
                    <select id="asg-form-course" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                        ${options}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">과제 제목</label>
                    <input type="text" id="asg-form-name" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="예: 알고리즘 2차 구현 과제">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">과제 설명</label>
                    <textarea id="asg-form-desc" rows="3" class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500" placeholder="과제 제출 세부 요건을 작성하세요..."></textarea>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">마감 일시</label>
                        <input type="datetime-local" id="asg-form-due" value="${defaultDue}" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">우선순위</label>
                        <select id="asg-form-priority" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                            <option value="high">상</option>
                            <option value="medium" selected>중</option>
                            <option value="low">하</option>
                        </select>
                    </div>
                </div>
                <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 border border-slate-800 hover:bg-slate-900 text-slate-400 rounded-xl text-xs font-semibold transition">취소</button>
                    <button type="submit" class="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold transition">등록 완료</button>
                </div>
            </form>
        `;
        
        if (this.state.courses.length === 0) {
            alert('과제를 등록하기 전에 먼저 수강 과목을 최소 1개 이상 추가해야 합니다.');
            window.location.hash = '#courses';
            return;
        }

        this.showModal('새 과제 등록', formHtml);
    }

    showEditAssignmentModal(asgId) {
        const asg = this.state.assignments.find(a => a.id === asgId);
        if (!asg) return;

        let options = '';
        this.state.courses.forEach(c => {
            options += `<option value="${c.id}" ${c.id === asg.courseId ? 'selected' : ''}>${c.name}</option>`;
        });

        const formHtml = `
            <form id="form-asg-crud" class="space-y-4" onsubmit="app.handleAssignmentSubmit(event)">
                <input type="hidden" id="asg-form-id" value="${asg.id}">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">연관 과목</label>
                    <select id="asg-form-course" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                        ${options}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">과제 제목</label>
                    <input type="text" id="asg-form-name" value="${asg.name}" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">과제 설명</label>
                    <textarea id="asg-form-desc" rows="3" class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">${asg.description}</textarea>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">마감 일시</label>
                        <input type="datetime-local" id="asg-form-due" value="${asg.dueDate}" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">우선순위</label>
                        <select id="asg-form-priority" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                            <option value="high" ${asg.priority === 'high' ? 'selected' : ''}>상</option>
                            <option value="medium" ${asg.priority === 'medium' ? 'selected' : ''}>중</option>
                            <option value="low" ${asg.priority === 'low' ? 'selected' : ''}>하</option>
                        </select>
                    </div>
                </div>
                <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 border border-slate-800 hover:bg-slate-900 text-slate-400 rounded-xl text-xs font-semibold transition">취소</button>
                    <button type="submit" class="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold transition">수정 완료</button>
                </div>
            </form>
        `;
        this.showModal('과제 수정', formHtml);
    }

    handleAssignmentSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('asg-form-id').value;
        const courseId = document.getElementById('asg-form-course').value;
        const name = document.getElementById('asg-form-name').value.trim();
        const description = document.getElementById('asg-form-desc').value.trim();
        const dueDate = document.getElementById('asg-form-due').value;
        const priority = document.getElementById('asg-form-priority').value;

        if (id) {
            // Update
            const index = this.state.assignments.findIndex(a => a.id === id);
            if (index !== -1) {
                // Preserving completed state
                const oldComplete = this.state.assignments[index].completed;
                this.state.assignments[index] = { id, courseId, name, description, dueDate, priority, completed: oldComplete };
            }
        } else {
            // Create
            const newId = 'asg_' + Math.random().toString(36).substr(2, 9);
            this.state.assignments.push({ id: newId, courseId, name, description, dueDate, priority, completed: false });
        }

        this.saveState();
        this.closeModal();

        // Refresh currently active view
        const hash = window.location.hash || '#dashboard';
        this.renderView(hash.replace('#', ''));
        
        // Re-run notifications
        this.runNotificationEngine();
    }

    deleteAssignment(asgId) {
        if (confirm('선택한 과제를 삭제하시겠습니까?')) {
            this.state.assignments = this.state.assignments.filter(a => a.id !== asgId);
            this.saveState();
            
            const hash = window.location.hash || '#dashboard';
            this.renderView(hash.replace('#', ''));
            this.runNotificationEngine();
        }
    }

    // ================= CRUD FORMS: EXAM =================
    showAddExamModal(presetDate = '') {
        let options = '';
        this.state.courses.forEach(c => {
            options += `<option value="${c.id}">${c.name}</option>`;
        });

        const defaultDate = presetDate || '2026-06-19';

        const formHtml = `
            <form id="form-exam-crud" class="space-y-4" onsubmit="app.handleExamSubmit(event)">
                <input type="hidden" id="exam-form-id" value="">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">연관 과목</label>
                    <select id="exam-form-course" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                        ${options}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">시험명</label>
                    <input type="text" id="exam-form-name" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="예: 기말고사 필기 시험">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">시험 날짜</label>
                        <input type="date" id="exam-form-date" value="${defaultDate}" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">시험 시간</label>
                        <input type="time" id="exam-form-time" value="10:00" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">시험 장소</label>
                    <input type="text" id="exam-form-location" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="예: 제2공학관 405호">
                </div>
                <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 border border-slate-800 hover:bg-slate-900 text-slate-400 rounded-xl text-xs font-semibold transition">취소</button>
                    <button type="submit" class="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold transition">등록 완료</button>
                </div>
            </form>
        `;

        if (this.state.courses.length === 0) {
            alert('시험 일정을 등록하기 전에 먼저 수강 과목을 최소 1개 이상 추가해야 합니다.');
            window.location.hash = '#courses';
            return;
        }

        this.showModal('새 시험 등록', formHtml);
    }

    showEditExamModal(examId) {
        const ex = this.state.exams.find(item => item.id === examId);
        if (!ex) return;

        let options = '';
        this.state.courses.forEach(c => {
            options += `<option value="${c.id}" ${c.id === ex.courseId ? 'selected' : ''}>${c.name}</option>`;
        });

        const formHtml = `
            <form id="form-exam-crud" class="space-y-4" onsubmit="app.handleExamSubmit(event)">
                <input type="hidden" id="exam-form-id" value="${ex.id}">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">연관 과목</label>
                    <select id="exam-form-course" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                        ${options}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">시험명</label>
                    <input type="text" id="exam-form-name" value="${ex.name}" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">시험 날짜</label>
                        <input type="date" id="exam-form-date" value="${ex.date}" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-300 mb-2">시험 시간</label>
                        <input type="time" id="exam-form-time" value="${ex.time}" required class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-2">시험 장소</label>
                    <input type="text" id="exam-form-location" value="${ex.location}" required class="appearance-none block w-full px-3 py-2.5 border border-slate-800 bg-slate-900 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm">
                </div>
                <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 border border-slate-800 hover:bg-slate-900 text-slate-400 rounded-xl text-xs font-semibold transition">취소</button>
                    <button type="submit" class="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold transition">수정 완료</button>
                </div>
            </form>
        `;
        this.showModal('시험 일정 수정', formHtml);
    }

    handleExamSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('exam-form-id').value;
        const courseId = document.getElementById('exam-form-course').value;
        const name = document.getElementById('exam-form-name').value.trim();
        const date = document.getElementById('exam-form-date').value;
        const time = document.getElementById('exam-form-time').value;
        const location = document.getElementById('exam-form-location').value.trim();

        if (id) {
            // Update
            const index = this.state.exams.findIndex(item => item.id === id);
            if (index !== -1) {
                this.state.exams[index] = { id, courseId, name, date, time, location };
            }
        } else {
            // Create
            const newId = 'exam_' + Math.random().toString(36).substr(2, 9);
            this.state.exams.push({ id: newId, courseId, name, date, time, location });
        }

        this.saveState();
        this.closeModal();

        const hash = window.location.hash || '#dashboard';
        this.renderView(hash.replace('#', ''));
        
        this.runNotificationEngine();
    }

    deleteExam(examId) {
        if (confirm('선택한 시험 일정을 정말 삭제하시겠습니까?')) {
            this.state.exams = this.state.exams.filter(item => item.id !== examId);
            this.saveState();
            
            const hash = window.location.hash || '#dashboard';
            this.renderView(hash.replace('#', ''));
            this.runNotificationEngine();
        }
    }
}

// Instantiate Global Application Object
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new TaskMateApp();
    // Expose app to window for inline onclick attributes
    window.app = app;
});
