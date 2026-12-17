    const STORAGE_KEY = 'TEACHER_PORTAL_PRO_WCAG_AAA_V8';

    let latestAiStructuredData = { test: null, flashcards: null };

    const ACCOUNTS = {
        teacher: { id: 't-101', email: 'harkot@stryi-college.edu.ua', name: 'Тетяна Гаркот', role: 'teacher', roleLabel: 'Викладач', avatar: 'ТГ' },
        student: { id: 105, email: 'petrenko.a@student.stryi-college.edu.ua', name: 'Петренко Артем Володимирович', role: 'student', roleLabel: 'Студент', avatar: 'ПА', group: 'K-31', book: 'К-3105' },
        parent: { id: 'p-105', email: 'petrenko.v@parent.stryi-college.edu.ua', name: 'Петренко Володимир Михайлович', role: 'parent', roleLabel: 'Батько', avatar: 'ВП', studentName: 'Петренко Артем Володимирович' }
    };

    const translations = {
        ua: {
            college_name: 'ВСП «Стрийський фаховий коледж ЛНУП»',
            era_label: 'Епоха:',
            spec_title: 'Спеціальність 121 «Інженерія програмного забезпечення»',
            course_sem: '3 Курс • Семестр 5',
            disc_name: 'Цифровий освітній простір викладача комп’ютерних наук',
            disc_desc: 'Навчально-методичний комплекс дисципліни ВСП «Стрийський фаховий коледж ЛНУП». Опорні лекції, лабораторні роботи, специфікації та методичні вказівки.',
            teacher_label: 'Викладач',
            consult_label: 'Консультації',
            chat_label: 'Чат курсу',
            cat_all: 'Усі матеріали',
            cat_lectures: '📖 Лекції',
            cat_labs: '🧪 Лабораторні',
            cat_exams: '📝 МКР та Заліки',
            my_gradecard_title: 'Моя навчальна картка успішності',
            student_label: 'Студент',
            book_number: 'Номер залікової',
            avg_score: 'Поточний середній бал',
            attest_status: 'Статус атестації',
            attest_sub: 'Допущено до диф. заліку',
            evaluated_count: 'Оцінено робіт / тем',
            evaluated_sub: 'Слідкуйте за новими оцінками',
            badges_title: 'Академічні досягнення та бейджі студента',
            whatif_title: 'Симулятор майбутніх оцінок («What-If» Калькулятор)',
            whatif_sub: 'Прогнозуйте ваш підсумковий бал та дізнайтесь, скільки потрібно отримати на майбутньому екзамені.',
            whatif_slider_lbl: 'Очікуваний бал за підсумковий тест/залік:',
            whatif_target_lbl: 'Бажана підсумкова оцінка ECTS:',
            whatif_result_lbl: 'Прогнозований результат:',
            grade_detail_title: 'Деталізація успішності за всіма темами занять',
            student_tests_title: 'Призначені тести та контрольні роботи',
            sandbox_title: '⚡ Live Code Sandbox & Лабораторний Тренажер',
            sandbox_sub: 'Інтерактивна розробка HTML, CSS та JavaScript прямо в браузері з миттєвим запуском',
            run_code: 'Запустити код',
            submit_to_teacher: 'Надіслати викладачу',
            homework_title: '📥 Перевірка робіт та GitHub Code Review',
            homework_sub: 'Черга відправлених лабораторних робіт студентів для рецензування викладачем',
            sub_list_title: 'Черга зданих робіт та відгуки',
            dash_title: 'Панель керування та аналітики викладача',
            add_topic_btn: '➕ Додати тему',
            journal_btn: 'Журнал',
            stat_groups: 'Закріплені групи',
            stat_avg: 'Середній бал успіху',
            stat_topics: 'Тем занять у журналі',
            stat_attest: 'Атестованість',
            chart_ects_title: 'Розподіл оцінок ECTS (Група К-31)',
            chart_trend_title: 'Динаміка успішності за темами',
            chart_group_title: 'Порівняння успішності груп',
            card_add_topic_title: '➕ Додати нову тему заняття',
            card_journal_title: 'Електронний журнал оцінок',
            card_report_title: 'Офіційна відомість (Форма Н-5.01)',
            group_label: 'Навчальна група:',
            search_student_label: 'Пошук студента:',
            filter_attest_label: 'Фільтр атестації:',
            batch_btn: 'Масова оцінка',
            tests_builder_title: 'Конструктор тестів та видача завдань',
            report_page_title: 'Екзаменаційна / Семестрова відомість',
            footer_college: 'ВСП «Стрийський фаховий коледж Львівського національного університету природокористування»'
        },
        en: {
            college_name: 'Stryi College of LNUP',
            era_label: 'Era:',
            spec_title: 'Specialty 121 "Software Engineering"',
            course_sem: 'Year 3 • Semester 5',
            disc_name: 'Web Programming & UI/UX Design',
            disc_desc: 'Methodological curriculum complex of Stryi College of LNUP. Core lectures, laboratory works, and specs.',
            teacher_label: 'Instructor',
            consult_label: 'Consultation',
            chat_label: 'Course Chat',
            cat_all: 'All Materials',
            cat_lectures: '📖 Lectures',
            cat_labs: '🧪 Lab Works',
            cat_exams: '📝 Exams',
            my_gradecard_title: 'My Student Academic Gradebook',
            student_label: 'Student',
            book_number: 'Gradebook ID',
            avg_score: 'Current Average Score',
            attest_status: 'Attestation Status',
            attest_sub: 'Admitted to Exam',
            evaluated_count: 'Evaluated Tasks',
            evaluated_sub: 'Track new grade releases',
            badges_title: 'Academic Achievements & Badges',
            whatif_title: 'Grade Prediction Calculator ("What-If")',
            whatif_sub: 'Simulate your target ECTS grade based on upcoming test scores.',
            whatif_slider_lbl: 'Expected score for upcoming final test:',
            whatif_target_lbl: 'Target ECTS Grade:',
            whatif_result_lbl: 'Predicted Final Score:',
            grade_detail_title: 'Grade Breakdown by Syllabus Topics',
            student_tests_title: 'Assigned Tests & Online Quizzes',
            sandbox_title: '⚡ Live Code Sandbox & Lab Environment',
            sandbox_sub: 'Interactive in-browser HTML, CSS & JavaScript development runner',
            run_code: 'Run Code',
            submit_to_teacher: 'Submit to Teacher',
            homework_title: '📥 Submissions & GitHub Code Review',
            homework_sub: 'Queue of student lab work submissions for review',
            sub_list_title: 'Submission Queue & Feedback',
            dash_title: 'Teacher Analytics & Dashboard',
            add_topic_btn: '➕ Add Topic',
            journal_btn: 'Journal',
            stat_groups: 'Assigned Groups',
            stat_avg: 'Average Class Score',
            stat_topics: 'Journal Topics',
            stat_attest: 'Attestation Rate',
            chart_ects_title: 'ECTS Grade Distribution (K-31)',
            chart_trend_title: 'Performance Trend by Topic',
            chart_group_title: 'Group Comparison Overview',
            card_add_topic_title: '➕ Add New Class Topic',
            card_journal_title: 'Electronic Gradebook',
            card_report_title: 'Official Report (Form H-5.01)',
            group_label: 'Class Group:',
            search_student_label: 'Search Student:',
            filter_attest_label: 'Attestation Filter:',
            batch_btn: 'Batch Grading',
            tests_builder_title: 'Test Builder & Assignment Engine',
            report_page_title: 'Semester Grade Report (Form H-5.01)',
            footer_college: 'Stryi College of Lviv National University of Environmental Sciences'
        }
    };

    const defaultState = {
        lang: 'ua',
        currentEra: 'present',
        colorTheme: 'default',
        visualMode: 'normal',
        colorBlindMode: 'none',
        fontScale: '100',
        dyslexiaFont: false,
        focusHighlight: false,
        reducedMotion: false,
        lineSpacing: false,
        letterSpacing: false,
        bigCursor: false,
        readingRuler: false,
        readingSpotlight: false,
        voiceOnFocus: false,
        cyberScanlines: false,
        currentUser: ACCOUNTS.teacher,
        registeredUsers: [],
        activeTab: 'dashboard',
        selectedGroup: 'K-31',
        gradeScale: '100',
        groups: [
            { key: 'K-31', code: 'К-31', name: 'К-31 (Інженерія ПЗ - 3 курс)' },
            { key: 'VP-21', code: 'ВП-21', name: 'ВП-21 (Веб-розробка - 2 курс)' },
            { key: 'P-41', code: 'П-41', name: "П-41 (Прикладна комп'ютеризація)" }
        ],
        journals: [
            { id: 'j-default', subject: 'Веб-програмування та UI/UX', group: 'K-31' }
        ],
        activeJournalId: 'j-default',
        activeMaterialCategory: 'all',
        editingCell: null,
        currentTestRun: null,

        notifications: [
            { title: 'Нова лабораторна робота', text: 'Петренко Артем надіслав ЛР №1 (CSS Flexbox)', date: '18:10' },
            { title: 'Оновлення розкладу', text: 'Заняття у вівторок перенесено в ауд. 214', date: '16:40' },
            { title: 'Нагадування про МКР', text: 'Модульний контроль групи К-31 відкриється о 10:00', date: 'Вчора' }
        ],

        parentMessages: [
            { sender: 'Гаркот Т. (Викладач)', text: 'Доброго дня! Артем показує відмінні результати у виконанні лабораторних робіт з Flexbox та Grid. Продовжуйте підтримку!', date: '10.11.2026' }
        ],

        studentsData: {
            'K-31': [
                { id: 101, name: 'Бойко Тарас Ігорович', book: 'К-3101', scores: { top_1: 95, top_2: 90, top_3: 88 } },
                { id: 102, name: 'Гнатюк Денис Васильович', book: 'К-3102', scores: { top_1: 75, top_2: 80, top_3: 70 } },
                { id: 103, name: 'Коваль Віталій Олександрович', book: 'К-3103', scores: { top_1: 98, top_2: 96, top_3: 100 } },
                { id: 104, name: 'Мельник Анастасія Сергіївна', book: 'К-3104', scores: { top_1: 65, top_2: 70, top_3: 60 } },
                { id: 105, name: 'Петренко Артем Володимирович', book: 'К-3105', scores: { top_1: 90, top_2: 92, top_3: 94 } },
                { id: 106, name: 'Шевченко Олена Михайлівна', book: 'К-3106', scores: { top_1: 85, top_2: 88, top_3: 90 } }
            ],
            'VP-21': [
                { id: 201, name: 'Андрієнко Маркіян', book: 'ВП-2101', scores: { top_1: 85, top_2: 80 } },
                { id: 202, name: 'Василенко Софія', book: 'ВП-2102', scores: { top_1: 90, top_2: 95 } }
            ],
            'P-41': [
                { id: 301, name: 'Дмитренко Ігор', book: 'П-4101', scores: { top_1: 92, top_2: 94 } }
            ]
        },

        topics: [
            { id: 'top_1', title: 'Тема 1. Вступ до HTML5 & CSS3', type: 'lecture', date: '01.09', desc: 'Основні поняття веб-розробки, семантична верстка, селектори та каскадність.' },
            { id: 'top_2', title: 'Лабораторна 1. CSS Flexbox Layout', type: 'lab', date: '08.09', desc: 'Побудова гнучких інтерфейсів за допомогою Flexbox, align-items, justify-content.' },
            { id: 'top_3', title: 'Тема 3. CSS Grid & Responsive UI', type: 'lecture', date: '15.09', desc: 'Двовимірні сітки CSS Grid, медіа-запити @media, респонсивні шаблони.' }
        ],

        attendanceData: {
            'K-31': [
                { studentId: 101, name: 'Бойко Тарас Ігорович', total: 28, present: 26, excused: 2, unexcused: 0, status: 'P' },
                { studentId: 102, name: 'Гнатюк Денис Васильович', total: 28, present: 22, excused: 4, unexcused: 2, status: 'П' },
                { studentId: 103, name: 'Коваль Віталій Олександрович', total: 28, present: 28, excused: 0, unexcused: 0, status: 'P' },
                { studentId: 104, name: 'Мельник Анастасія Сергіївна', total: 28, present: 20, excused: 3, unexcused: 5, status: 'Н' },
                { studentId: 105, name: 'Петренко Артем Володимирович', total: 28, present: 26, excused: 2, unexcused: 0, status: 'P' },
                { studentId: 106, name: 'Шевченко Олена Михайлівна', total: 28, present: 27, excused: 1, unexcused: 0, status: 'P' }
            ]
        },

        submissions: [
            { id: 'sub-1', studentId: 105, studentName: 'Петренко Артем', topicId: 'top_2', topicTitle: 'Лабораторна 1. CSS Flexbox', url: 'https://github.com/petrenko/flexbox-card-demo', date: '2026-10-12', status: 'approved', score: 90, feedback: 'Гарно побудована верстка Flexbox!' }
        ],

        flashcards: [
            { id: 1, q: 'У чому головна відмінність між CSS Flexbox та CSS Grid?', a: 'Flexbox є одновимірною системою (рядок або колонка), а Grid — двовимірною (рядки та колонки одночасно).' },
            { id: 2, q: 'Що повертає асинхронна функція async function?', a: 'Вона завжди повертає об’єкт Promise (Проміс).' },
            { id: 3, q: 'Який статус коду HTTP означає "Not Found"?', a: 'Код HTTP 404 означає, що ресурс не знайдено на сервері.' },
            { id: 4, q: 'Метод querySelector повертає...', a: 'Перший елемент документа, який відповідає вказаному селектору CSS.' }
        ],
        flashcardIdx: 0,
        flashcardFlipped: false,
        flashcardsMasteredCount: 3,

        timetable: [
            { time: '08:30 - 09:50', num: 1, subject: 'Об’єктно-орієнтоване програмування', group: 'К-31', room: 'Ауд. 210', teacher: 'Мельник І. В.', status: 'completed', link: 'https://meet.google.com' },
            { time: '10:05 - 11:25', num: 2, subject: 'Веб-програмування та UI/UX', group: 'К-31', room: 'Ауд. 214', teacher: 'Гаркот Т.', status: 'live', link: 'https://meet.google.com/stryi-web' },
            { time: '11:40 - 13:00', num: 3, subject: 'Бази даних та SQL', group: 'ВП-21', room: 'Ауд. 305', teacher: 'Гаркот Т.', status: 'next', link: 'https://meet.google.com' }
        ],

        capstones: [
            { id: 'c-1', studentName: 'Петренко Артем Володимирович', title: 'Інтерактивна платформа Цифровий освітній простір викладача комп’ютерних наук', repo: 'https://github.com/petrenko/teacher-portal', demo: 'https://stryi-portal.vercel.app', scores: { code: 24, arch: 23, ui: 25, defense: 22 }, total: 94 }
        ],

        tests: [
            {
                id: 't-1',
                title: 'Тест 1. Основи CSS Flexbox & Layouts',
                discipline: 'Веб-програмування та UI/UX',
                duration: 15,
                questions: [
                    { q: 'Яка CSS-властивість вмикає Flexbox контейнер?', opts: ['display: flex;', 'position: absolute;', 'float: left;', 'flex: 1;'], correct: 0 },
                    { q: 'Яка властивість вирівнює елементи вздовж головної осі Flexbox?', opts: ['align-items', 'justify-content', 'flex-direction', 'align-content'], correct: 1 }
                ]
            }
        ],
        assignments: [
            { id: 'a-1', testId: 't-1', targetType: 'group', targetVal: 'K-31', deadline: '2026-12-01 23:59', doneCount: 4, avgScore: 92 }
        ],
        docs: [
            { title: 'Робоча програма дисципліни "Веб-програмування"', group: 'Спеціальність 121', size: '1.8 МБ', date: '01.09.2025' }
        ]
    };

    /* Група К-41: список студентів */
    const K41_NAMES = [
'Бабій Максим Олегович',
'Бацай Олександр Андрійович',
'Бондаренко Олександр Ростиславович',
'Боросовський Іван Романович',
'Гнатів Владислав Васильович',
'Гордінець Андрій Володимирович',
'Гоцак Роман Володимирович',
'Гук Євген Володимирович',
'Забранюк Артем Олексійович',
'Каличак Іван Ігорович',
'Карпин Любов Іванівна',
'Кобільник Максим Степанович',
'Ковалишин Максим Васильович',
'Козак Андріана Володимирівна',
'Козак Володимир Ярославович',
'Курпіта Василь Петрович',
'Ладичак Іванна Василівна',
'Лесняк Євген Мар’янович',
'Небещанська Христина Володимирівна',
'Никитюк Надія Борисівна',
'Одинак Богдан Володимирович',
'Оріховський Святослав Назарович',
'Павлюх Роман Богданович',
'Пашко Ростислав Володимирович',
'Прокопчук Максим Миколайович',
'Путято Ігор Віталійович',
'Пшебетевська Діана Сергіївна',
'Ревеняла Богдан Анатолійович',
'Романишин Володимир Михайлович',
'Савчин Андрій Михайлович',
'Смуток Іван Васильович',
'Солиган Владислав Андрійович',
'Солонинка Максим Іванович',
'Тронь Михайло Васильович',
'Федько Павло-Назар Іванович',
'Фішко Артур Віталійович',
'Шиврін Арсен Михайлович',
'Якіш Андрій Васильович'
    ];
    function seedGroupK41() {
        if (!state.groups) state.groups = [];
        if (!state.studentsData) state.studentsData = {};
        if (!state.groups.some(g => g.key === 'K-41')) state.groups.push({ key: 'K-41', code: 'К-41', name: 'К-41' });
        if (!state.studentsData['K-41'] || !state.studentsData['K-41'].length) {
            state.studentsData['K-41'] = K41_NAMES.slice().sort((a, b) => a.localeCompare(b, 'uk')).map((name, i) => ({ id: 401 + i, name, book: 'К-41' + String(i + 1).padStart(2, '0'), scores: {} }));
        }
    }

    let state = JSON.parse(JSON.stringify(defaultState));
    seedGroupK41();
    let chartEctsInstance = null, chartTrendInstance = null, chartGroupCompInstance = null;

    class SoundEngine {
        constructor() { this.ctx = null; this.muted = false; }
        init() {
            if (!this.ctx) {
                try {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (AudioCtx) this.ctx = new AudioCtx();
                } catch(e) {}
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                try { this.ctx.resume(); } catch(e) {}
            }
        }
        toggleMute() {
            this.muted = !this.muted;
            const icon = document.getElementById('audio-toggle-icon');
            if (this.muted) {
                if (icon) icon.className = "fa-solid fa-volume-xmark text-slate-500";
                showToast(state.lang === 'ua' ? 'Звук вимкнено' : 'Muted', 'info');
            } else {
                if (icon) icon.className = "fa-solid fa-volume-high text-amber-400";
                showToast(state.lang === 'ua' ? 'Звук увімкнено' : 'Unmuted', 'info');
            }
        }
        playSuccessChime() {
            if (this.muted) return;
            try {
                this.init(); if (!this.ctx) return;
                [523.25, 659.25, 783.99].forEach((freq, idx) => {
                    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
                    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.08);
                    gain.gain.setValueAtTime(0.08, this.ctx.currentTime + idx * 0.08);
                    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.08 + 0.25);
                    osc.connect(gain); gain.connect(this.ctx.destination);
                    osc.start(this.ctx.currentTime + idx * 0.08);
                    osc.stop(this.ctx.currentTime + idx * 0.08 + 0.25);
                });
            } catch(e) {}
        }
    }
    const sounds = new SoundEngine();
    function toggleAudioMute() { sounds.toggleMute(); }

    function setEra(era) {
        state.currentEra = era;
        saveStateToStorage();
        const body = document.body;
        const badge = document.getElementById('era-badge');
        const stampHero = document.getElementById('era-stamp-hero');

        body.classList.remove('era-1950', 'era-present', 'era-future');

        if (era === '1950') {
            body.classList.add('era-1950');
            if (badge) badge.innerText = "🕹️ 1950 (Ретро)";
            if (stampHero) stampHero.classList.remove('hidden');
        } else if (era === 'future') {
            body.classList.add('era-future');
            if (badge) badge.innerText = "🚀 2077 (Quantum HUD)";
            if (stampHero) stampHero.classList.add('hidden');
        } else {
            body.classList.add('era-present');
            if (badge) badge.innerText = "📱 Сьогодення 2026";
            if (stampHero) stampHero.classList.add('hidden');
        }
    }

    function setColorTheme(theme) {
        state.colorTheme = theme;
        saveStateToStorage();
        const body = document.body;
        body.classList.remove('theme-emerald', 'theme-nordic', 'theme-purple', 'theme-dracula', 'theme-sepia');
        if (theme && theme !== 'default') {
            body.classList.add(`theme-${theme}`);
        }
        const select = document.getElementById('color-theme-select');
        if (select) select.value = theme;
    }

    function openAccessibilityModal() {
        const modal = document.getElementById('modal-accessibility');
        if (modal) {
            modal.classList.remove('hidden');
            setTimeout(() => modal.classList.remove('opacity-0'), 10);
        }
    }

    function closeAccessibilityModal() {
        const modal = document.getElementById('modal-accessibility');
        if (modal) {
            modal.classList.add('opacity-0');
            setTimeout(() => modal.classList.add('hidden'), 200);
        }
    }

    function saveAccessibilitySettings() {
        saveStateToStorage();
        sounds.playSuccessChime();
        showToast(state.lang === 'ua' ? 'Налаштування доступності успішно збережено! ♿' : 'Accessibility settings saved successfully! ♿', 'success');
        closeAccessibilityModal();
    }

    function resetAccessibilityDefaults() {
        setVisualMode('normal');
        setColorBlindMode('none');
        setFontScale('100');
        setColorTheme('default');
        state.dyslexiaFont = false;
        state.bigCursor = false;
        state.readingRuler = false;
        state.readingSpotlight = false;
        document.body.classList.remove('dyslexia-font', 'big-cursor', 'ultra-high-contrast', 'light-high-contrast', 'yellow-high-contrast', 'monochrome-mode', 'invert-mode');
        
        const chkDyslexia = document.getElementById('a11y-chk-dyslexia');
        if (chkDyslexia) chkDyslexia.checked = false;
        const chkCursor = document.getElementById('a11y-chk-cursor');
        if (chkCursor) chkCursor.checked = false;
        
        saveStateToStorage();
        showToast('Налаштування доступності скинуто до стандартних', 'info');
    }

    function switchA11yTab(tabName) {
        ['themes', 'reading', 'speech'].forEach(t => {
            const pane = document.getElementById(`a11y-pane-${t}`);
            const btn = document.getElementById(`a11y-tab-${t}`);
            if (pane) pane.classList.toggle('hidden', t !== tabName);
            if (btn) {
                if (t === tabName) {
                    btn.className = "px-3 py-2 border-b-2 border-amber-400 text-amber-400 whitespace-nowrap";
                } else {
                    btn.className = "px-3 py-2 border-b-2 border-transparent text-slate-400 hover:text-white whitespace-nowrap";
                }
            }
        });
    }

    function setVisualMode(mode) {
        state.visualMode = mode;
        const body = document.body;
        body.classList.remove('ultra-high-contrast', 'light-high-contrast', 'yellow-high-contrast', 'monochrome-mode', 'invert-mode');

        if (mode === 'ultra-contrast') body.classList.add('ultra-high-contrast');
        if (mode === 'light-contrast') body.classList.add('light-high-contrast');
        if (mode === 'yellow-contrast') body.classList.add('yellow-high-contrast');
        if (mode === 'monochrome') body.classList.add('monochrome-mode');
        if (mode === 'invert') body.classList.add('invert-mode');

        saveStateToStorage();
        showToast(`Візуальний режим: ${mode}`, 'info');
    }

    function setColorBlindMode(mode) {
        state.colorBlindMode = mode;
        const body = document.body;
        body.classList.remove('protanopia-filter', 'deuteranopia-filter', 'tritanopia-filter');
        if (mode !== 'none') {
            body.classList.add(`${mode}-filter`);
        }
        saveStateToStorage();
        showToast(`Режим дальтонізму: ${mode}`, 'info');
    }

    function setFontScale(scale) {
        state.fontScale = scale;
        const html = document.documentElement;
        html.classList.remove('font-scale-125', 'font-scale-150');
        if (scale === '125') html.classList.add('font-scale-125');
        if (scale === '150') html.classList.add('font-scale-150');
        saveStateToStorage();
    }

    function toggleReadingRuler() {
        state.readingRuler = !state.readingRuler;
        const ruler = document.getElementById('reading-ruler');
        if (ruler) ruler.style.display = state.readingRuler ? 'block' : 'none';
        const chk = document.getElementById('a11y-chk-ruler');
        if (chk) chk.checked = state.readingRuler;
        saveStateToStorage();
    }

    function toggleReadingSpotlight() {
        state.readingSpotlight = !state.readingSpotlight;
        const spot = document.getElementById('reading-spotlight');
        if (spot) spot.style.display = state.readingSpotlight ? 'block' : 'none';
        const chk = document.getElementById('a11y-chk-spotlight');
        if (chk) chk.checked = state.readingSpotlight;
        saveStateToStorage();
    }

    function toggleBigCursor() {
        state.bigCursor = !state.bigCursor;
        document.body.classList.toggle('big-cursor', state.bigCursor);
        const chk = document.getElementById('a11y-chk-cursor');
        if (chk) chk.checked = state.bigCursor;
        saveStateToStorage();
    }

    function toggleDyslexiaFont() {
        const chk = document.getElementById('a11y-chk-dyslexia');
        state.dyslexiaFont = chk ? chk.checked : !state.dyslexiaFont;
        document.body.classList.toggle('dyslexia-font', state.dyslexiaFont);
        saveStateToStorage();
    }

    let speechSynth = window.speechSynthesis;
    let currentUtterance = null;

    function getUkrainianVoice() {
        if (!speechSynth) return null;
        const voices = speechSynth.getVoices();
        return voices.find(v => v.lang.includes('uk') || v.lang.includes('UK')) || null;
    }

    function speakActiveSection() {
        if (!speechSynth) { showToast('Браузер не підтримує мовлення', 'error'); return; }
        stopSpeech();

        const activeSec = document.querySelector('.view-section:not(.hidden)');
        if (!activeSec) return;

        const rateSelect = document.getElementById('tts-rate-select');
        const rate = parseFloat(rateSelect ? rateSelect.value : '1.0');

        const textToRead = activeSec.innerText.replace(/\s+/g, ' ').substring(0, 1200);
        currentUtterance = new SpeechSynthesisUtterance(textToRead);
        currentUtterance.lang = 'uk-UA';
        currentUtterance.rate = rate;
        const voice = getUkrainianVoice();
        if (voice) currentUtterance.voice = voice;

        speechSynth.speak(currentUtterance);
        showToast('Озвучення сторінки розпочато 🔊', 'info');
    }

    function stopSpeech() {
        if (speechSynth) speechSynth.cancel();
    }

    function startVoiceCommands() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            showToast('Розпізнавання голосу не підтримується', 'error');
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = 'uk-UA';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        showToast('Слухаю голосову команду... 🎤', 'info');
        recognition.start();

        recognition.onresult = (event) => {
            const cmd = event.results[0][0].transcript.toLowerCase();
            showToast(`Команда: "${cmd}"`, 'success');
            if (cmd.includes('журнал')) switchTab('journal');
            else if (cmd.includes('матеріал')) switchTab('materials');
            else if (cmd.includes('розклад')) switchTab('timetable');
            else if (cmd.includes('доступність')) openAccessibilityModal();
        };
    }

    function toggleLanguage() {
        state.lang = state.lang === 'ua' ? 'en' : 'ua';
        saveStateToStorage();
        updateLanguageUI();
        showToast(state.lang === 'ua' ? 'Українська мова 🇺🇦' : 'English language 🇬🇧', 'info');
    }

    function updateLanguageUI() {
        const lang = state.lang || 'ua';
        const dict = translations[lang] || translations.ua;

        const flagEl = document.getElementById('lang-flag');
        const labelEl = document.getElementById('lang-label');
        if (flagEl) flagEl.innerText = lang === 'ua' ? '🇺🇦' : '🇬🇧';
        if (labelEl) labelEl.innerText = lang.toUpperCase();

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) {
                el.innerText = dict[key];
            }
        });
    }

    function initApp() {
        setEra('present');
        setColorTheme(state.colorTheme || 'default');
        setVisualMode(state.visualMode || 'normal');
        setColorBlindMode(state.colorBlindMode || 'none');
        setFontScale(state.fontScale || '100');

        document.body.classList.toggle('dyslexia-font', !!state.dyslexiaFont);
        document.body.classList.toggle('big-cursor', !!state.bigCursor);

        renderUserProfile();
        renderNavTabs();
        renderNotifications();
        updateSessionBanner();
        updateLanguageUI();
        switchTab(state.activeTab || 'dashboard');
    }

    function renderUserProfile() {
        const bar = document.getElementById('user-profile-bar');
        if (!bar) return;
        if (!state.currentUser) {
            bar.innerHTML = `
                <div class="hidden lg:flex items-center gap-1.5 mr-2" role="group" aria-label="Швидкий вхід за роллю">
                    <button onclick="quickLogin('teacher')" class="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition-colors"><i class="fa-solid fa-chalkboard-user"></i> Викладач</button>
                    <button onclick="quickLogin('student')" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition-colors"><i class="fa-solid fa-user-graduate"></i> Студент</button>
                    <button onclick="quickLogin('parent')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition-colors"><i class="fa-solid fa-people-roof"></i> Батьки</button>
                </div>
                <button onclick="openRegisterModal()" class="hidden sm:inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold px-3 py-1.5 rounded-xl text-xs mr-1.5 transition-colors"><i class="fa-solid fa-user-plus"></i> Реєстрація</button>
                <button onclick="openLoginModal()" class="bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-xl text-xs"><i class="fa-solid fa-right-to-bracket"></i> Увійти</button>`;
            return;
        }
        const user = state.currentUser;
        bar.innerHTML = `
            <div class="flex items-center">
                <div class="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-amber-400 text-slate-950 border-2 border-white/40 flex items-center justify-center font-extrabold text-xs shadow">${user.avatar}</div>
                <div class="hidden sm:block ml-2 text-left">
                    <div class="text-xs font-bold text-white">${user.name} <span class="text-[9px] bg-amber-400/20 text-amber-300 px-1 py-0.2 rounded">${user.roleLabel}</span></div>
                </div>
                <button onclick="logout()" title="Вийти" class="ml-2 p-1 text-slate-400 hover:text-rose-400"><i class="fa-solid fa-right-from-bracket"></i></button>
            </div>
        `;
    }

    function quickLogin(role) { loginAs(ACCOUNTS[role]); }

    function loginAs(user) {
        const role = user.role;
        state.currentUser = user;
        state.activeTab = role === 'teacher' ? 'dashboard' : role === 'parent' ? 'parent-portal' : 'my-grades';
        saveStateToStorage();
        showToast(`Вхід: ${state.currentUser.name}`, 'success');
        closeRegisterModal();
        closeLoginModal();
        renderUserProfile();
        renderNavTabs();
        updateSessionBanner();
        switchTab(state.activeTab);
    }

    function logout() {
        state.currentUser = null;
        state.activeTab = 'materials';
        saveStateToStorage();
        renderUserProfile();
        renderNavTabs();
        updateSessionBanner();
        switchTab('materials');
    }

    function openLoginModal() {
        const modal = document.getElementById('modal-auth');
        if (modal) { modal.classList.remove('hidden'); setTimeout(() => modal.classList.remove('opacity-0'), 10); }
    }

    function closeLoginModal() {
        const modal = document.getElementById('modal-auth');
        if (modal) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
    }

    let authSelectedRole = 'teacher';
    function selectAuthTab(role) {
        authSelectedRole = role;
        const emailInput = document.getElementById('auth-email');
        if (emailInput && ACCOUNTS[role]) emailInput.value = ACCOUNTS[role].email;
        ['teacher', 'student', 'parent'].forEach(r => {
            const btn = document.getElementById(`auth-tab-${r}`);
            if (btn) {
                btn.className = r === role ? "flex-1 py-2 rounded-lg text-center bg-white text-slate-900 shadow font-bold" : "flex-1 py-2 rounded-lg text-center text-slate-400 hover:text-white";
            }
        });
    }

    function handleFormLogin(e) {
        e.preventDefault();
        const email = (document.getElementById('auth-email')?.value || '').trim().toLowerCase();
        const password = document.getElementById('auth-password')?.value || '';
        const registered = (state.registeredUsers || []).find(u => u.email.toLowerCase() === email);
        if (registered) {
            if (registered.password !== password) { showToast('Невірний пароль', 'error'); return; }
            loginAs(registered);
            return;
        }
        const byEmail = Object.keys(ACCOUNTS).find(r => ACCOUNTS[r].email.toLowerCase() === email);
        quickLogin(byEmail || authSelectedRole);
    }

    /* ===== REGISTRATION ===== */
    let regSelectedRole = 'student';
    const GROUP_LABELS = { 'K-31': 'К-31', 'VP-21': 'ВП-21', 'P-41': 'П-41' };

    function openRegisterModal() {
        closeLoginModal();
        const groupSel = document.getElementById('reg-group');
        const childSel = document.getElementById('reg-child');
        if (groupSel) groupSel.innerHTML = Object.keys(state.studentsData).map(g => `<option value="${g}">${GROUP_LABELS[g] || g}</option>`).join('');
        if (childSel) childSel.innerHTML = Object.keys(state.studentsData).map(g =>
            `<optgroup label="Група ${GROUP_LABELS[g] || g}">` + state.studentsData[g].map(st => `<option value="${st.id}">${st.name}</option>`).join('') + `</optgroup>`
        ).join('');
        const err = document.getElementById('reg-error'); if (err) err.classList.add('hidden');
        selectRegRole('student');
        const modal = document.getElementById('modal-register');
        if (modal) { modal.classList.remove('hidden'); setTimeout(() => modal.classList.remove('opacity-0'), 10); }
    }

    function closeRegisterModal() {
        const modal = document.getElementById('modal-register');
        if (modal && !modal.classList.contains('hidden')) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
    }

    function selectRegRole(role) {
        regSelectedRole = role;
        ['student', 'parent', 'teacher'].forEach(r => {
            const btn = document.getElementById(`reg-tab-${r}`);
            if (btn) btn.className = r === role ? "flex-1 py-2 rounded-lg text-center bg-white text-slate-900 shadow font-bold" : "flex-1 py-2 rounded-lg text-center text-slate-400 hover:text-white";
        });
        document.getElementById('reg-field-group')?.classList.toggle('hidden', role !== 'student');
        document.getElementById('reg-field-child')?.classList.toggle('hidden', role !== 'parent');
        document.getElementById('reg-field-dept')?.classList.toggle('hidden', role !== 'teacher');
    }

    function handleRegister(e) {
        e.preventDefault();
        const errBox = document.getElementById('reg-error');
        const fail = (msg) => { if (errBox) { errBox.innerText = msg; errBox.classList.remove('hidden'); } };
        const name = document.getElementById('reg-name').value.trim().replace(/\s+/g, ' ');
        const email = document.getElementById('reg-email').value.trim().toLowerCase();
        const pass = document.getElementById('reg-password').value;
        const pass2 = document.getElementById('reg-password2').value;
        if (name.split(' ').length < 2) return fail('Вкажіть щонайменше прізвище та ім’я.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Введіть коректну електронну пошту.');
        if (pass.length < 6) return fail('Пароль має містити щонайменше 6 символів.');
        if (pass !== pass2) return fail('Паролі не збігаються.');
        if (!document.getElementById('reg-agree').checked) return fail('Потрібна згода на обробку даних.');
        const taken = Object.values(ACCOUNTS).some(a => a.email.toLowerCase() === email) || (state.registeredUsers || []).some(u => u.email.toLowerCase() === email);
        if (taken) return fail('Акаунт із такою поштою вже існує.');

        const parts = name.split(' ');
        const avatar = ((parts[0][0] || '') + (parts[1][0] || '')).toUpperCase();
        const user = { id: 'u-' + Date.now(), email, name, password: pass, role: regSelectedRole, avatar };

        if (regSelectedRole === 'student') {
            const group = document.getElementById('reg-group').value;
            const list = state.studentsData[group];
            const prefix = (GROUP_LABELS[group] || group);
            const book = prefix + String(list.length + 1).padStart(2, '0');
            const sid = Date.now();
            list.push({ id: sid, name, book, scores: {} });
            Object.assign(user, { id: sid, roleLabel: 'Студент', group, book });
        } else if (regSelectedRole === 'parent') {
            const childId = parseInt(document.getElementById('reg-child').value, 10);
            let child = null;
            Object.values(state.studentsData).forEach(l => { const f = l.find(st => st.id === childId); if (f) child = f; });
            Object.assign(user, { roleLabel: 'Батьки', studentId: childId, studentName: child ? child.name : '' });
        } else {
            Object.assign(user, { roleLabel: 'Викладач', department: document.getElementById('reg-dept').value.trim() });
        }

        state.registeredUsers = state.registeredUsers || [];
        state.registeredUsers.push(user);
        ['reg-name', 'reg-email', 'reg-password', 'reg-password2', 'reg-dept'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        document.getElementById('reg-agree').checked = false;
        if (errBox) errBox.classList.add('hidden');
        showToast('Реєстрація успішна!', 'success');
        loginAs(user);
    }

    function findStudentById(id) {
        for (const g of Object.keys(state.studentsData)) {
            const f = state.studentsData[g].find(st => st.id === id);
            if (f) return f;
        }
        return null;
    }

    function renderParentPortal() {
        const u = state.currentUser;
        const child = (u && u.role === 'parent' && u.studentId ? findStudentById(u.studentId) : null) || findStudentById(105);
        const avgEl = document.getElementById('parent-stat-avg');
        if (avgEl && child) {
            const vals = Object.values(child.scores || {}).filter(v => typeof v === 'number');
            avgEl.innerText = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';
        }
        const list = document.getElementById('parent-messages-list');
        if (list) {
            const msgs = state.parentMessages || [];
            list.innerHTML = msgs.length ? msgs.map(m => `
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div class="flex justify-between gap-2"><span class="font-bold text-slate-800">${m.sender}</span><span class="text-slate-400">${m.date}</span></div>
                    <div class="text-slate-600">${m.text}</div>
                </div>`).join('') : '<div class="text-xs text-slate-400">Повідомлень поки немає.</div>';
        }
    }
    function toggleNotificationsMenu() {
        const menu = document.getElementById('notifications-menu');
        if (menu) menu.classList.toggle('hidden');
    }

    function clearNotifications() {
        state.notifications = [];
        renderNotifications();
        showToast('Сповіщення очищено', 'info');
    }

    function renderNotifications() {
        const list = document.getElementById('notifications-list');
        const badge = document.getElementById('notif-badge');
        if (badge) badge.innerText = state.notifications.length;
        if (!list) return;

        if (state.notifications.length === 0) {
            list.innerHTML = `<div class="text-slate-500 italic text-center py-2">Немає нових сповіщень</div>`;
            return;
        }

        list.innerHTML = state.notifications.map(n => `
            <div class="p-2 bg-slate-800/80 rounded-xl border border-slate-700/60">
                <div class="flex justify-between font-bold text-slate-200">
                    <span>${n.title}</span>
                    <span class="text-[9px] text-slate-400 font-normal">${n.date}</span>
                </div>
                <p class="text-slate-400 text-[11px] mt-0.5">${n.text}</p>
            </div>
        `).join('');
    }

    function getNavGroups(role) {
        const T = (id, label, icon) => ({ id, label, icon });
        if (role === 'guest') return [
            T('materials', 'Матеріали', 'fa-book-open'), T('timetable', 'Розклад', 'fa-calendar-days'),
            T('flashcards', 'Флеш-картки', 'fa-layer-group'), T('sandbox', 'Code Sandbox', 'fa-code'),
            T('teacher-profile', 'Про викладача', 'fa-user-tie')
        ];
        if (role === 'parent') return [
            T('parent-portal', 'Кабінет батьків', 'fa-users-viewfinder'), T('timetable', 'Розклад', 'fa-calendar-days'),
            T('attendance', 'Відвідуваність', 'fa-clipboard-user'), T('materials', 'Матеріали', 'fa-book-open'),
            T('teacher-profile', 'Про викладача', 'fa-user-tie')
        ];
        if (role === 'student') return [
            { label: 'Навчання', icon: 'fa-graduation-cap', items: [T('materials', 'Матеріали', 'fa-book-open'), T('my-grades', 'Успішність & XP', 'fa-chart-line'), T('timetable', 'Розклад', 'fa-calendar-days')] },
            { label: 'Практика', icon: 'fa-laptop-code', items: [T('sandbox', 'Sandbox', 'fa-code'), T('homework', 'Здані роботи', 'fa-paper-plane'), T('capstone', 'Курсові', 'fa-diagram-project')] },
            { label: 'Досягнення', icon: 'fa-trophy', items: [T('flashcards', 'Флеш-картки', 'fa-layer-group'), T('certificates', 'Грамота', 'fa-award')] },
            T('teacher-profile', 'Про викладача', 'fa-user-tie')
        ];
        return [
            T('dashboard', 'Панель викладача', 'fa-chart-pie'),
            { label: 'Навчальний процес', icon: 'fa-chalkboard-user', items: [T('journal', 'Журнал', 'fa-table'), T('timetable', 'Розклад', 'fa-calendar-days'), T('attendance', 'Відвідуваність', 'fa-clipboard-user')] },
            { label: 'Роботи студентів', icon: 'fa-folder-open', items: [T('homework', 'Перевірка робіт', 'fa-list-check'), T('capstone', 'Курсові', 'fa-diagram-project'), T('sandbox', 'Sandbox', 'fa-code')] },
            { label: 'Документи', icon: 'fa-file-lines', items: [T('reports', 'Відомість Н-5.01', 'fa-file-signature'), T('certificates', 'Грамота', 'fa-award')] },
            T('materials', 'Матеріали', 'fa-book-open'),
        T('teacher-profile', 'Про викладача', 'fa-user-tie')
        ];
    }

    function closeNavMenus() {
        document.querySelectorAll('#nav-tabs-container [data-nav-panel]').forEach(p => p.classList.add('hidden'));
        document.querySelectorAll('#nav-tabs-container [data-nav-toggle]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    }

    function toggleNavMenu(btn) {
        const panel = btn.parentElement.querySelector('[data-nav-panel]');
        const wasOpen = !panel.classList.contains('hidden');
        closeNavMenus();
        if (wasOpen) return;
        panel.classList.remove('hidden');
        btn.setAttribute('aria-expanded', 'true');
        panel.style.left = '0px'; panel.style.right = 'auto';
        const r = panel.getBoundingClientRect();
        if (r.right > window.innerWidth - 8) { panel.style.left = 'auto'; panel.style.right = '0px'; }
    }

    function renderNavTabs() {
        const container = document.getElementById('nav-tabs-container');
        if (!container) return;
        container.innerHTML = '';
        const role = state.currentUser ? state.currentUser.role : 'guest';
        const baseBtn = 'px-3.5 py-3 border-b-2 flex items-center gap-2 whitespace-nowrap text-xs sm:text-[13px] font-semibold transition-all ';
        const activeCls = 'border-amber-400 text-amber-400 bg-white/5';
        const idleCls = 'border-transparent text-slate-300 hover:text-white hover:bg-white/5';

        getNavGroups(role).forEach(entry => {
            const wrap = document.createElement('div');
            wrap.className = 'relative';
            if (!entry.items) {
                const btn = document.createElement('button');
                btn.className = baseBtn + (state.activeTab === entry.id ? activeCls : idleCls);
                btn.setAttribute('role', 'menuitem');
                if (state.activeTab === entry.id) btn.setAttribute('aria-current', 'page');
                btn.innerHTML = `<i class="fa-solid ${entry.icon}"></i><span>${entry.label}</span>`;
                btn.onclick = () => { closeNavMenus(); switchTab(entry.id); };
                wrap.appendChild(btn);
            } else {
                const active = entry.items.find(i => i.id === state.activeTab);
                const btn = document.createElement('button');
                btn.setAttribute('data-nav-toggle', '');
                btn.setAttribute('aria-haspopup', 'true');
                btn.setAttribute('aria-expanded', 'false');
                btn.className = baseBtn + (active ? activeCls : idleCls);
                btn.innerHTML = `<i class="fa-solid ${entry.icon}"></i><span>${entry.label}</span>${active ? `<span class="hidden xl:inline text-[11px] font-bold bg-amber-400/15 text-amber-300 px-1.5 py-0.5 rounded">${active.label}</span>` : ''}<i class="fa-solid fa-chevron-down text-[9px] opacity-70"></i>`;
                btn.onclick = (e) => { e.stopPropagation(); toggleNavMenu(btn); };
                const panel = document.createElement('div');
                panel.setAttribute('data-nav-panel', '');
                panel.setAttribute('role', 'menu');
                panel.className = 'hidden absolute top-full left-0 mt-1 min-w-[230px] bg-slate-950 border border-slate-700 rounded-xl shadow-2xl p-1.5 z-40';
                entry.items.forEach(it => {
                    const item = document.createElement('button');
                    const isActive = state.activeTab === it.id;
                    item.setAttribute('role', 'menuitem');
                    if (isActive) item.setAttribute('aria-current', 'page');
                    item.className = 'w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 text-[13px] font-semibold transition-colors ' + (isActive ? 'bg-amber-400/15 text-amber-300' : 'text-slate-200 hover:bg-white/10 hover:text-white');
                    item.innerHTML = `<i class="fa-solid ${it.icon} w-4 text-center"></i><span class="flex-1">${it.label}</span>${isActive ? '<i class="fa-solid fa-circle text-[6px]"></i>' : ''}`;
                    item.onclick = () => { closeNavMenus(); switchTab(it.id); };
                    panel.appendChild(item);
                });
                wrap.appendChild(btn);
                wrap.appendChild(panel);
            }
            container.appendChild(wrap);
        });
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#nav-tabs-container')) closeNavMenus();
    });

    function updateSessionBanner() {
        const banner = document.getElementById('session-info-banner');
        if (!banner) return;
        const role = state.currentUser ? state.currentUser.role : 'guest';
        if (role === 'guest') {
            banner.className = "mb-6 p-4 rounded-xl flex items-center justify-between shadow-sm bg-amber-50 border border-amber-200 text-amber-900";
            banner.innerHTML = `<div class="flex items-center gap-3"><i class="fa-solid fa-user-slash text-xl text-amber-600"></i><div class="text-xs sm:text-sm"><span class="font-bold">Гостьовий режим.</span> Входьте для здачі робіт.</div></div><button onclick="openLoginModal()" class="text-xs font-bold px-3 py-1.5 bg-amber-600 text-white rounded-lg">Увійти →</button>`;
        } else if (role === 'parent') {
            banner.className = "mb-6 p-4 rounded-xl flex items-center justify-between shadow-sm bg-purple-50 border border-purple-200 text-purple-900";
            banner.innerHTML = `<div class="flex items-center gap-3"><i class="fa-solid fa-users-viewfinder text-xl text-purple-600"></i><div class="text-xs sm:text-sm"><span class="font-bold">Кабінет батьків: Петренко В. М.</span> Огляд успішності дитини.</div></div><button onclick="quickLogin('teacher')" class="text-xs font-bold underline">Викладач →</button>`;
        } else if (role === 'student') {
            banner.className = "mb-6 p-4 rounded-xl flex items-center justify-between shadow-sm bg-blue-50 border border-blue-200 text-blue-900";
            banner.innerHTML = `<div class="flex items-center gap-3"><i class="fa-solid fa-user-graduate text-xl text-blue-600"></i><div class="text-xs sm:text-sm"><span class="font-bold">Студент: ${state.currentUser.name}.</span> XP та Sandbox активні.</div></div><button onclick="quickLogin('teacher')" class="text-xs font-bold underline">Викладач →</button>`;
        } else {
            banner.className = "mb-6 p-4 rounded-xl flex items-center justify-between shadow-sm bg-emerald-50 border border-emerald-200 text-emerald-900";
            banner.innerHTML = `<div class="flex items-center gap-3"><i class="fa-solid fa-user-shield text-xl text-emerald-600"></i><div class="text-xs sm:text-sm"><span class="font-bold">Викладач: Гаркот Т.</span> Повний адміністративний доступ.</div></div><button onclick="quickLogin('student')" class="text-xs font-bold underline">Режим студента →</button>`;
        }
    }

    function switchTab(tabId) {
        state.activeTab = tabId;
        saveStateToStorage();
        renderNavTabs();
        document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));

        const secMap = {
            'materials': 'view-student-materials',
            'my-grades': 'view-student-grades',
            'student-tests': 'view-student-tests',
            'sandbox': 'view-sandbox',
            'homework': 'view-homework',
            'timetable': 'view-timetable',
            'attendance': 'view-attendance',
            'capstone': 'view-capstone',
            'flashcards': 'view-flashcards',
            'ai-assistant': 'view-ai-assistant',
            'certificates': 'view-certificates',
            'parent-portal': 'view-parent-portal',
            'dashboard': 'view-teacher-dashboard',
            'journal': 'view-teacher-journal',
            'tests': 'view-teacher-tests',
            'reports': 'view-teacher-reports',
            'plans': 'view-teacher-plans',
            'teacher-profile': 'view-teacher-profile'
        };

        const targetSecId = secMap[tabId];
        if (targetSecId) {
            const el = document.getElementById(targetSecId);
            if (el) el.classList.remove('hidden');
        }

        if (tabId === 'materials') renderMaterials();
        else if (tabId === 'my-grades') renderStudentPersonalGrades();
        else if (tabId === 'student-tests') renderStudentTests();
        else if (tabId === 'sandbox') initSandbox();
        else if (tabId === 'homework') renderHomeworkQueue();
        else if (tabId === 'timetable') renderTimetable();
        else if (tabId === 'attendance') renderAttendanceMatrix();
        else if (tabId === 'capstone') renderCapstones();
        else if (tabId === 'flashcards') renderFlashcards();
        else if (tabId === 'certificates') updateCertificatePreview();
        else if (tabId === 'dashboard') { updateDashboardStats(); initOrUpdateCharts(); }
        else if (tabId === 'journal') renderJournal();
        else if (tabId === 'tests') renderTeacherTests();
        else if (tabId === 'reports') renderReports();
        else if (tabId === 'parent-portal') renderParentPortal();
    }

    function renderMaterials() {
        const grid = document.getElementById('materials-grid');
        if (!grid) return;
        const searchVal = (document.getElementById('search-materials')?.value || '').toLowerCase();
        grid.innerHTML = '';

        const filtered = state.topics.filter(t => {
            const matchCat = state.activeMaterialCategory === 'all' || t.type === state.activeMaterialCategory;
            const matchSearch = t.title.toLowerCase().includes(searchVal) || (t.desc && t.desc.toLowerCase().includes(searchVal));
            return matchCat && matchSearch;
        });

        if (filtered.length === 0) {
            grid.innerHTML = `<div class="col-span-full text-center text-slate-400 py-12 italic">Матеріалів за вказаними критеріями не знайдено</div>`;
            return;
        }

        filtered.forEach(t => {
            const card = document.createElement('div');
            card.className = "bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative group";
            
            let badgeStyle = 'bg-blue-100 text-blue-800';
            let badgeText = '📖 Лекція';
            if (t.type === 'lab') {
                badgeStyle = 'bg-emerald-100 text-emerald-800';
                badgeText = '🧪 Лабораторна';
            } else if (t.type === 'exam') {
                badgeStyle = 'bg-purple-100 text-purple-800';
                badgeText = '📝 МКР / Залік';
            }

            card.innerHTML = `
                <div>
                    <div class="flex justify-between items-center mb-3">
                        <span class="text-xs font-bold px-2.5 py-0.5 rounded-full ${badgeStyle}">${badgeText}</span>
                        <div class="flex items-center gap-2">
                            <span class="text-xs text-slate-400">${t.date || ''}</span>
                            <button onclick="deleteMaterial('${t.id}')" title="Вилучити матеріал" class="text-slate-400 hover:text-rose-500 transition-colors p-1"><i class="fa-solid fa-trash-can text-xs"></i></button>
                        </div>
                    </div>
                    <h4 class="font-bold text-slate-900 text-base mb-2">${t.title}</h4>
                    <p class="text-xs text-slate-500 leading-relaxed mb-4">${t.desc || 'Навчально-методичні вказівки та матеріали занять'}</p>
                </div>
                <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    ${t.url && t.url !== '#' ? `<a href="${t.url}" target="_blank" class="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm"><i class="fa-solid fa-external-link"></i> Відкрити файл</a>` : `<button onclick="showToast('Завантаження матеріалу...', 'success')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1"><i class="fa-solid fa-download"></i> PDF Завантажити</button>`}
                </div>
            `;
            window.attachToCard?.(card, t.id);
            grid.appendChild(card);
        });
    }

    function openAddMaterialModal() {
        const modal = document.getElementById('modal-add-material');
        if (modal) { 
            modal.classList.remove('hidden'); 
            setTimeout(() => {
                modal.classList.remove('opacity-0');
                document.getElementById('mat-title-input')?.focus();
            }, 10); 
        }
    }

    function closeAddMaterialModal() {
        const modal = document.getElementById('modal-add-material');
        if (modal) { 
            modal.classList.add('opacity-0'); 
            setTimeout(() => modal.classList.add('hidden'), 200); 
        }
    }

    function saveMaterialForm(e) {
        e.preventDefault();
        const title = document.getElementById('mat-title-input')?.value.trim();
        const type = document.getElementById('mat-type-input')?.value || 'lecture';
        const date = document.getElementById('mat-date-input')?.value.trim() || '26.11';
        const desc = document.getElementById('mat-desc-input')?.value.trim() || '';
        const url = document.getElementById('mat-url-input')?.value.trim() || '#';

        if (!title) return;

        const newId = 'top_' + Date.now();
        const newMaterial = { id: newId, title, type, date, desc, url };

        state.topics.push(newMaterial);

        Object.keys(state.studentsData).forEach(groupKey => {
            (state.studentsData[groupKey] || []).forEach(st => {
                st.scores[newId] = 85;
            });
        });

        saveStateToStorage();
        closeAddMaterialModal();
        renderMaterials();
        renderJournal();
        
        if (document.getElementById('mat-title-input')) document.getElementById('mat-title-input').value = '';
        if (document.getElementById('mat-desc-input')) document.getElementById('mat-desc-input').value = '';
        if (document.getElementById('mat-url-input')) document.getElementById('mat-url-input').value = '';

        sounds.playSuccessChime();
        showToast('Новий матеріал успішно додано!', 'success');
    }

    function deleteMaterial(materialId) {
        if (confirm('Вилучити цей матеріал?')) {
            state.topics = state.topics.filter(t => t.id !== materialId);
            saveStateToStorage();
            renderMaterials();
            renderJournal();
            showToast('Матеріал вилучено з системи', 'info');
        }
    }

    function setMaterialCategory(cat) { state.activeMaterialCategory = cat; renderMaterials(); }
    function filterMaterials() { renderMaterials(); }

    function renderTimetable() {
        const grid = document.getElementById('timetable-cards-grid');
        if (!grid) return;
        grid.innerHTML = '';
        state.timetable.forEach(t => {
            const card = document.createElement('div');
            card.className = "bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between";
            card.innerHTML = `
                <div>
                    <div class="flex justify-between items-center mb-3">
                        <span class="font-mono text-xs font-bold text-brand-600">Пара №${t.num} (${t.time})</span>
                        <span class="bg-emerald-100 text-emerald-800 font-bold text-xs px-2.5 py-1 rounded-full">${t.status}</span>
                    </div>
                    <h4 class="font-bold text-slate-900 text-base mb-1">${t.subject}</h4>
                    <div class="text-xs text-slate-500 space-y-1 mb-4">
                        <div>Група: <strong>${t.group}</strong></div>
                        <div>Аудиторія: <strong>${t.room}</strong></div>
                    </div>
                </div>
                <div class="flex gap-2">
                    <a href="${t.link}" target="_blank" class="w-full py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs text-center flex items-center justify-center gap-1"><i class="fa-solid fa-video"></i> Підключитися</a>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function renderAttendanceMatrix() {
        const tbody = document.getElementById('attendance-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        const list = state.attendanceData['K-31'] || [];
        list.forEach(st => {
            const pct = Math.round((st.present / st.total) * 100);
            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 border-b border-slate-200 text-center";
            tr.innerHTML = `
                <td class="p-3 text-left font-bold text-slate-900">${st.name}</td>
                <td class="p-3">${st.total} год</td>
                <td class="p-3 font-bold text-emerald-600">${st.present} год</td>
                <td class="p-3 text-amber-600">${st.excused} год</td>
                <td class="p-3 text-rose-600 font-bold">${st.unexcused} год</td>
                <td class="p-3 font-extrabold text-brand-600">${pct}%</td>
                <td class="p-3"><span class="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">${pct >= 90 ? '🟢 Без ризику' : '⚠️ Увага'}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    function renderCapstones() {
        const grid = document.getElementById('capstone-projects-grid');
        if (!grid) return;
        grid.innerHTML = '';
        state.capstones.forEach(c => {
            const card = document.createElement('div');
            card.className = "bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between";
            card.innerHTML = `
                <div>
                    <div class="flex justify-between items-start mb-2">
                        <span class="text-xs font-bold bg-amber-400/20 text-amber-900 px-2.5 py-0.5 rounded border border-amber-400/30">Курсовий проєкт</span>
                        <span class="text-2xl font-extrabold text-brand-600">${c.total} / 100</span>
                    </div>
                    <h4 class="font-extrabold text-slate-900 text-lg mb-1">${c.title}</h4>
                    <p class="text-xs text-slate-500 mb-4">Студент: <strong>${c.studentName}</strong></p>
                </div>
                <div class="flex gap-2 border-t pt-3">
                    <a href="${c.repo}" target="_blank" class="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold text-center">GitHub Repo</a>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function renderFlashcards() {
        const cardEl = document.getElementById('flashcard-element');
        if (!cardEl) return;
        const fc = state.flashcards[state.flashcardIdx || 0];
        cardEl.style.transform = state.flashcardFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)';

        cardEl.innerHTML = `
            <div class="absolute inset-0 backface-hidden p-8 flex flex-col justify-between">
                <div class="flex justify-between text-xs text-amber-400 font-bold">
                    <span>Питання #${(state.flashcardIdx || 0) + 1} / ${state.flashcards.length}</span>
                    <span>Натисніть 🔄</span>
                </div>
                <div class="text-lg sm:text-xl font-bold text-center text-white my-auto">${fc.q}</div>
            </div>

            <div class="absolute inset-0 backface-hidden rotate-y-180 p-8 flex flex-col justify-between bg-gradient-to-br from-emerald-950 to-slate-900 rounded-2xl">
                <div class="flex justify-between text-xs text-emerald-400 font-bold">
                    <span>Правильна відповідь</span>
                    <span>Натисніть 🔄</span>
                </div>
                <div class="text-sm sm:text-base font-medium text-center text-emerald-100 my-auto">${fc.a}</div>
            </div>
        `;
        const fcProg = document.getElementById('fc-progress');
        if (fcProg) fcProg.innerText = `${state.flashcardsMasteredCount} / ${state.flashcards.length}`;
    }

    function flipFlashcard() { state.flashcardFlipped = !state.flashcardFlipped; renderFlashcards(); }
    function markFlashcard(known) {
        if (known) state.flashcardsMasteredCount = Math.min(state.flashcards.length, state.flashcardsMasteredCount + 1);
        state.flashcardFlipped = false;
        state.flashcardIdx = (state.flashcardIdx + 1) % state.flashcards.length;
        renderFlashcards();
        sounds.playSuccessChime();
    }
    function shuffleFlashcards() { state.flashcards.sort(() => Math.random() - 0.5); renderFlashcards(); }

    const SANDBOX_TEMPLATES = {
        flexbox: { html: `<div style="display:flex;gap:10px;"><div style="background:#10b981;color:white;padding:15px;border-radius:8px;">Card 1</div><div style="background:#3b82f6;color:white;padding:15px;border-radius:8px;">Card 2</div></div>`, css: `body{font-family:sans-serif;padding:20px;}`, js: `console.log("Flexbox Sandbox Template loaded!");` },
        counter: { html: `<h2>Interactive Counter</h2><button id="btn">Click me: 0</button>`, css: `body{font-family:sans-serif;padding:20px;} button{padding:10px 20px;font-size:16px;background:#2563eb;color:white;border:none;border-radius:8px;cursor:pointer;}`, js: `let count=0; document.getElementById('btn').onclick=()=>{ count++; document.getElementById('btn').innerText='Click me: '+count; console.log("Counter value: "+count); };` }
    };

    function initSandbox() { loadSandboxTemplate(); }
    function loadSandboxTemplate() {
        const sel = document.getElementById('sandbox-template-select');
        const key = sel ? sel.value : 'flexbox';
        const tmpl = SANDBOX_TEMPLATES[key] || SANDBOX_TEMPLATES.flexbox;
        if (document.getElementById('sandbox-html')) document.getElementById('sandbox-html').value = tmpl.html;
        if (document.getElementById('sandbox-css')) document.getElementById('sandbox-css').value = tmpl.css;
        if (document.getElementById('sandbox-js')) document.getElementById('sandbox-js').value = tmpl.js;
        runSandboxCode();
    }

    function runSandboxCode() {
        const html = document.getElementById('sandbox-html')?.value || '';
        const css = document.getElementById('sandbox-css')?.value || '';
        const js = document.getElementById('sandbox-js')?.value || '';
        const iframe = document.getElementById('sandbox-preview');
        if (!iframe) return;

        const consoleScript = `<script>
            window.console.log = function(...args) { window.parent.postMessage({type:'log', data: args.join(' ')}, '*'); };
        <\/script>`;

        iframe.srcdoc = `<!DOCTYPE html><html><head><style>${css}</style>${consoleScript}</head><body>${html}<script>${js}<\/script></body></html>`;
    }

    window.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'log') {
            const logsContainer = document.getElementById('sandbox-console-logs');
            if (logsContainer) {
                const entry = document.createElement('div');
                entry.className = 'text-emerald-400';
                entry.innerText = `[LOG] ${e.data.data}`;
                logsContainer.appendChild(entry);
            }
        }
    });

    function clearSandboxConsole() {
        const logsContainer = document.getElementById('sandbox-console-logs');
        if (logsContainer) logsContainer.innerHTML = `<div class="text-slate-500 italic">// Console logs will appear here...</div>`;
    }

    function submitSandboxToTeacher() { showToast('Код з Live Sandbox надіслано!', 'success'); }

    function renderHomeworkQueue() {
        const tbody = document.getElementById('homework-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        state.submissions.forEach(sub => {
            const tr = document.createElement('tr');
            tr.className = "border-b border-slate-200 hover:bg-slate-50 transition-colors";
            tr.innerHTML = `
                <td class="p-3 font-bold text-slate-900">${sub.studentName}</td>
                <td class="p-3 text-brand-600 font-semibold">${sub.topicTitle}</td>
                <td class="p-3 font-mono text-xs">${sub.kind === 'sandbox' ? '<span class="text-slate-600 font-semibold"><i class="fa-solid fa-code"></i> Sandbox</span>' : `<a href="${sub.url}" target="_blank" rel="noopener" class="text-blue-600 hover:underline"><i class="fa-brands fa-github"></i> GitHub</a>`}</td>
                <td class="p-3 text-slate-500">${sub.date}</td>
                <td class="p-3 text-center">${sub.status === 'pending' ? '<span class="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full">⏳ Очікує перевірки</span>' : '<span class="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-0.5 rounded-full">✅ Зараховано</span>'}</td>
                <td class="p-3 text-center font-extrabold text-emerald-600">${sub.score == null ? '—' : sub.score}</td>
                <td class="p-3 text-center"><button onclick="${sub.kind === 'sandbox' ? `viewSandboxSubmission('${sub.id}')` : `showToast('Перегляд...', 'info')`}" class="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg">Перегляд</button></td>
            `;
            tbody.appendChild(tr);
        });
    }

    function updateDashboardStats() {
        const topicCnt = document.getElementById('dash-topics-count');
        if (topicCnt) topicCnt.innerText = state.topics.length;
        const gc = document.getElementById('dash-groups-count');
        const gl = document.getElementById('dash-groups-list');
        if (gc) gc.innerText = (state.groups || []).length;
        if (gl) gl.innerText = (state.groups || []).map(g => g.code).join(', ');
    }

    function initOrUpdateCharts() {
        if (typeof Chart === 'undefined') return;
        try {
            // 1. ECTS Doughnut Chart
            const ctxEcts = document.getElementById('chartEctsCanvas')?.getContext('2d');
            if (ctxEcts) {
                if (chartEctsInstance) chartEctsInstance.destroy();
                chartEctsInstance = new Chart(ctxEcts, {
                    type: 'doughnut',
                    data: {
                        labels: ['A (90-100)', 'B (82-89)', 'C (75-81)', 'D (67-74)', 'E (60-66)', 'FX (<60)'],
                        datasets: [{
                            data: [4, 1, 1, 0, 0, 0],
                            backgroundColor: ['#10b981', '#3b82f6', '#6366f1', '#f59e0b', '#d97706', '#ef4444'],
                            borderWidth: 2,
                            borderColor: '#ffffff'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: 'bottom', labels: { font: { size: 10 } } }
                        }
                    }
                });
            }

            // 2. Line Chart: Динаміка успішності за темами (К-31)
            const ctxTrend = document.getElementById('chartTrendCanvas')?.getContext('2d');
            if (ctxTrend) {
                if (chartTrendInstance) chartTrendInstance.destroy();

                const topicLabels = (state.topics || []).map(t => (t.date || '') + ' ' + (t.title.length > 12 ? t.title.substring(0, 12) + '...' : t.title));
                const topicAverages = (state.topics || []).map(t => {
                    const k31Students = state.studentsData['K-31'] || [];
                    let sum = 0, count = 0;
                    k31Students.forEach(st => {
                        const score = st.scores?.[t.id];
                        if (typeof score === 'number') { sum += score; count++; }
                    });
                    return count > 0 ? Math.round(sum / count) : 85;
                });

                chartTrendInstance = new Chart(ctxTrend, {
                    type: 'line',
                    data: {
                        labels: topicLabels.length > 0 ? topicLabels : ['01.09 Тема 1', '08.09 ЛР 1', '15.09 Тема 3'],
                        datasets: [{
                            label: 'Середній бал (К-31)',
                            data: topicAverages.length > 0 ? topicAverages : [86, 88, 91],
                            borderColor: '#10b981',
                            backgroundColor: 'rgba(16, 185, 129, 0.15)',
                            fill: true,
                            tension: 0.35,
                            pointBackgroundColor: '#10b981',
                            pointRadius: 5
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            y: { min: 50, max: 100, ticks: { stepSize: 10, font: { size: 10 } } },
                            x: { ticks: { font: { size: 10 } } }
                        },
                        plugins: { legend: { display: false } }
                    }
                });
            }

            // 3. Bar Chart: Порівняння успішності груп
            const ctxComp = document.getElementById('chartGroupCompCanvas')?.getContext('2d');
            if (ctxComp) {
                if (chartGroupCompInstance) chartGroupCompInstance.destroy();

                const groupNames = ['К-31', 'ВП-21', 'П-41'];
                const groupAvgs = groupNames.map((gName, idx) => {
                    const gKey = idx === 0 ? 'K-31' : (idx === 1 ? 'VP-21' : 'P-41');
                    const students = state.studentsData[gKey] || [];
                    let totalSum = 0, totalCount = 0;
                    students.forEach(st => {
                        if (st.scores) {
                            Object.values(st.scores).forEach(val => {
                                if (typeof val === 'number') { totalSum += val; totalCount++; }
                            });
                        }
                    });
                    return totalCount > 0 ? Math.round(totalSum / totalCount) : (idx === 0 ? 88 : (idx === 1 ? 84 : 91));
                });

                chartGroupCompInstance = new Chart(ctxComp, {
                    type: 'bar',
                    data: {
                        labels: groupNames,
                        datasets: [{
                            label: 'Середній бал теми',
                            data: groupAvgs,
                            backgroundColor: ['#2563eb', '#f59e0b', '#10b981'],
                            borderRadius: 8
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            y: { min: 50, max: 100, ticks: { stepSize: 10, font: { size: 10 } } },
                            x: { ticks: { font: { size: 11, weight: 'bold' } } }
                        },
                        plugins: { legend: { display: false } }
                    }
                });
            }
        } catch(err) {
            console.error("Помилка відмальовки графіків:", err);
        }
    }

    function openAddTopicModal() {
        const modal = document.getElementById('modal-add-topic');
        if (modal) { modal.classList.remove('hidden'); setTimeout(() => modal.classList.remove('opacity-0'), 10); }
    }

    function closeAddTopicModal() {
        const modal = document.getElementById('modal-add-topic');
        if (modal) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
    }

    function openConsultationModal() {
        const modal = document.getElementById('modal-consultation');
        if (!modal) return;
        const d = document.getElementById('consult-date');
        if (d) { const t = new Date().toISOString().slice(0, 10); d.min = t; if (!d.value) d.value = t; }
        modal.classList.remove('hidden');
        setTimeout(() => { modal.classList.remove('opacity-0'); document.getElementById('consult-topic')?.focus(); }, 10);
    }

    function closeConsultationModal() {
        const modal = document.getElementById('modal-consultation');
        if (modal) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
    }

    function submitConsultation(e) {
        e.preventDefault();
        const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const dateVal = document.getElementById('consult-date')?.value || '';
        const format = document.getElementById('consult-format')?.value || '';
        const topic = (document.getElementById('consult-topic')?.value || '').trim();
        if (!dateVal || !topic) return;
        const [y, m, d] = dateVal.split('-');
        const dateStr = `${d}.${m}.${y}`;
        const sender = state.currentUser ? `${state.currentUser.name} (Батьки)` : 'Батьки';

        state.parentMessages = state.parentMessages || [];
        state.parentMessages.push({
            sender,
            text: `Запит на консультацію: ${esc(dateStr)}, ${esc(format)}. Тема: ${esc(topic)}`,
            date: dateStr
        });
        state.notifications.unshift({
            title: '💬 Запит на консультацію',
            text: `${esc(sender)} — ${esc(dateStr)}, ${esc(format)}: ${esc(topic).substring(0, 80)}`,
            date: 'Щойно'
        });

        saveStateToStorage();
        closeConsultationModal();
        document.getElementById('consult-topic').value = '';
        renderParentPortal();
        renderNotifications();
        showToast('Запит на консультацію надіслано викладачу!', 'success');
    }

    function saveTopicForm(e) {
        e.preventDefault();
        const name = document.getElementById('topic-name')?.value;
        const type = document.getElementById('topic-type')?.value;
        const date = document.getElementById('topic-date')?.value;

        if (!state.activeJournalId) { showToast('Спочатку створіть журнал для цієї групи', 'error'); closeAddTopicModal(); return; }
        const newId = 'top_' + Date.now();
        state.topics.push({ id: newId, title: name, type, date, journalId: state.activeJournalId });
        if (state.activeJournalId === 'j-default') (state.studentsData['K-31'] || []).forEach(st => st.scores[newId] = 85);

        saveStateToStorage();
        closeAddTopicModal();
        renderJournal();
        showToast('Нову тему додано!', 'success');
    }

    function deleteTopic(topicId) {
        state.topics = state.topics.filter(t => t.id !== topicId);
        saveStateToStorage();
        renderJournal();
        showToast('Тему вилучено з журналу', 'info');
    }

    function openBatchGradeModal() {
        const select = document.getElementById('batch-topic-select');
        if (select) {
            select.innerHTML = journalTopics().map(t => `<option value="${t.id}">${jpEsc(t.title)}</option>`).join('');
        }
        const five = gradeScale() === '5', bi = document.getElementById('batch-grade-value'), bl = document.getElementById('batch-grade-label');
        if (bi) { bi.min = five ? 2 : 0; bi.max = five ? 5 : 100; bi.value = five ? 4 : 85; }
        if (bl) bl.textContent = five ? 'Оцінка (2–5) для всіх студентів групи:' : 'Бал для всіх студентів групи:';
        const modal = document.getElementById('modal-batch-grade');
        if (modal) { modal.classList.remove('hidden'); setTimeout(() => modal.classList.remove('opacity-0'), 10); }
    }

    function closeBatchGradeModal() {
        const modal = document.getElementById('modal-batch-grade');
        if (modal) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
    }

    function applyBatchGrade(e) {
        e.preventDefault();
        const topicId = document.getElementById('batch-topic-select')?.value;
        const parsed = parseGradeInput(document.getElementById('batch-grade-value')?.value, gradeScale());
        if (parsed.error) { showToast(parsed.error, 'error'); return; }
        if (!topicId) { showToast('У журналі ще немає тем', 'error'); return; }
        (state.studentsData[state.selectedGroup] || []).forEach(st => st.scores[topicId] = parsed.value);
        saveStateToStorage();
        renderJournal();
        closeBatchGradeModal();
        showToast('Масову оцінку виставлено!', 'success');
    }

    function changeJournalGroup() {
        const sel = document.getElementById('journal-group-select');
        if (sel) state.selectedGroup = sel.value;
        const js = (state.journals || []).filter(j => j.group === state.selectedGroup);
        state.activeJournalId = js.length ? js[0].id : null;
        saveStateToStorage();
        renderJournal();
    }

    function getScoreBadgeClass(val) {
        if (val === 'Н/Б') return 'bg-slate-900 text-amber-400 font-bold';
        const score = typeof val === 'number' ? val : parseInt(val, 10);
        if (isNaN(score)) return 'bg-slate-200 text-slate-800 font-bold';
        if (score >= 90) return 'bg-emerald-500 text-white font-bold';
        if (score >= 75) return 'bg-blue-500 text-white font-bold';
        if (score >= 60) return 'bg-amber-500 text-white font-bold';
        return 'bg-rose-500 text-white font-bold';
    }

    function getEctsGradeText(score) {
        if (score >= 90) return 'A (Відмінно)';
        if (score >= 75) return 'B-C (Добре)';
        if (score >= 60) return 'D-E (Задовільно)';
        return 'FX (Неатест)';
    }


    /* ===== ГРУПИ, СТУДЕНТИ ТА ЖУРНАЛИ ЗА ПРЕДМЕТАМИ ===== */
    function jpEsc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
    function openJpModal(id) {
        if (id === 'modal-add-student' || id === 'modal-add-journal') {
            const sel = document.getElementById(id === 'modal-add-student' ? 'add-student-group' : 'new-journal-group');
            if (sel) {
                sel.innerHTML = (state.groups || []).map(g => `<option value="${jpEsc(g.key)}">Група ${jpEsc(g.name)}</option>`).join('');
                sel.value = state.selectedGroup;
            }
        }
        const modal = document.getElementById(id);
        if (modal) { modal.classList.remove('hidden'); setTimeout(() => modal.classList.remove('opacity-0'), 10); }
    }
    function closeJpModal(id) {
        const modal = document.getElementById(id);
        if (modal) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
    }
    function getActiveJournal() {
        return (state.journals || []).find(j => j.id === state.activeJournalId) || null;
    }
    function journalTopics() {
        if (!state.activeJournalId) return [];
        return state.topics.filter(t => (t.journalId || 'j-default') === state.activeJournalId);
    }
    function parseStudentNames(text) {
        return String(text || '').split(/\r?\n/).map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
    }
    function addStudentsToGroup(groupKey, names) {
        const g = (state.groups || []).find(x => x.key === groupKey);
        if (!g) return 0;
        if (!state.studentsData[groupKey]) state.studentsData[groupKey] = [];
        const list = state.studentsData[groupKey];
        let added = 0;
        names.forEach(name => {
            if (list.some(s => s.name.toLowerCase() === name.toLowerCase())) return;
            let n = list.length + 1;
            let book = g.code.replace(/\s+/g, '') + String(n).padStart(2, '0');
            while (list.some(s => s.book === book)) { n++; book = g.code.replace(/\s+/g, '') + String(n).padStart(2, '0'); }
            list.push({ id: Date.now() * 100 + added + Math.floor(Math.random() * 90), name, book, scores: {} });
            added++;
        });
        return added;
    }
    function syncJournalControls() {
        const groups = state.groups || [];
        const gSel = document.getElementById('journal-group-select');
        if (gSel) {
            gSel.innerHTML = groups.map(g => `<option value="${jpEsc(g.key)}">Група ${jpEsc(g.name)}</option>`).join('');
            gSel.value = state.selectedGroup;
        }
        const jSel = document.getElementById('journal-select');
        if (jSel) {
            const js = (state.journals || []).filter(j => j.group === state.selectedGroup);
            jSel.innerHTML = js.length ? js.map(j => `<option value="${jpEsc(j.id)}">${jpEsc(j.subject)}</option>`).join('') : '<option value="">— немає журналів —</option>';
            if (state.activeJournalId) jSel.value = state.activeJournalId;
        }
        const rSel = document.getElementById('report-group-select');
        if (rSel) {
            const cur = rSel.value;
            rSel.innerHTML = groups.map(g => `<option value="${jpEsc(g.key)}">Група ${jpEsc(g.name)}</option>`).join('');
            rSel.value = groups.some(g => g.key === cur) ? cur : state.selectedGroup;
        }
        const banner = document.getElementById('journal-subject-banner');
        if (banner) {
            const j = getActiveJournal();
            const g = groups.find(x => x.key === state.selectedGroup);
            const cnt = (state.studentsData[state.selectedGroup] || []).length;
            banner.innerHTML = j
                ? `<span><i class="fa-solid fa-book-open mr-1"></i>Предмет: <b>${jpEsc(j.subject)}</b></span><span>Група: <b>${jpEsc(g ? g.code : '')}</b></span><span>Студентів: <b>${cnt}</b></span>`
                : `<span>Для групи <b>${jpEsc(g ? g.code : '')}</b> ще немає журналу. Натисніть «Новий журнал», щоб створити його з назвою предмета.</span><span>Студентів: <b>${cnt}</b></span>`;
        }
    }
    function changeJournal() {
        const sel = document.getElementById('journal-select');
        if (sel && sel.value) { state.activeJournalId = sel.value; saveStateToStorage(); }
        renderJournal();
    }
    function saveGroupForm(e) {
        e.preventDefault();
        const code = (document.getElementById('new-group-code')?.value || '').trim();
        const desc = (document.getElementById('new-group-desc')?.value || '').trim();
        if (!code) return;
        if ((state.groups || []).some(g => g.code.toLowerCase() === code.toLowerCase())) { showToast('Група з таким кодом уже існує', 'error'); return; }
        const key = 'G' + Date.now();
        state.groups.push({ key, code, name: desc ? `${code} (${desc})` : code });
        state.studentsData[key] = [];
        const added = addStudentsToGroup(key, parseStudentNames(document.getElementById('new-group-students')?.value));
        state.selectedGroup = key;
        const js = (state.journals || []).filter(j => j.group === key);
        state.activeJournalId = js.length ? js[0].id : null;
        saveStateToStorage();
        closeJpModal('modal-add-group');
        ['new-group-code', 'new-group-desc', 'new-group-students'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        renderJournal();
        updateDashboardStats();
        showToast(`Групу ${code} створено${added ? `, студентів: ${added}` : ''}`, 'success');
    }
    function saveStudentsForm(e) {
        e.preventDefault();
        const key = document.getElementById('add-student-group')?.value;
        const names = parseStudentNames(document.getElementById('add-student-names')?.value);
        if (!key || !names.length) return;
        const added = addStudentsToGroup(key, names);
        state.selectedGroup = key;
        const js = (state.journals || []).filter(j => j.group === key);
        if (!js.some(j => j.id === state.activeJournalId)) state.activeJournalId = js.length ? js[0].id : null;
        saveStateToStorage();
        closeJpModal('modal-add-student');
        const el = document.getElementById('add-student-names'); if (el) el.value = '';
        renderJournal();
        showToast(added ? `Додано студентів: ${added}` : 'Усі ці студенти вже є в групі', added ? 'success' : 'info');
    }
    function saveJournalForm(e) {
        e.preventDefault();
        const subject = (document.getElementById('new-journal-subject')?.value || '').trim();
        const group = document.getElementById('new-journal-group')?.value;
        if (!subject || !group) return;
        if ((state.journals || []).some(j => j.group === group && j.subject.toLowerCase() === subject.toLowerCase())) { showToast('Такий журнал для цієї групи вже існує', 'error'); return; }
        const id = 'j-' + Date.now();
        state.journals.push({ id, subject, group });
        state.selectedGroup = group;
        state.activeJournalId = id;
        saveStateToStorage();
        closeJpModal('modal-add-journal');
        const el = document.getElementById('new-journal-subject'); if (el) el.value = '';
        renderJournal();
        showToast(`Журнал «${subject}» створено`, 'success');
    }

    /* ANCHORED STICKY JOURNAL RENDER ENGINE */
    /* ===== 5-бальна шкала (дані зберігаються як 0-100; шкала змінює відображення й введення) ===== */
    const FIVE_SCALE = [
        { g: 5, min: 90, eq: 95, label: 'відмінно' },
        { g: 4, min: 74, eq: 82, label: 'добре' },
        { g: 3, min: 60, eq: 67, label: 'задовільно' },
        { g: 2, min: 0, eq: 45, label: 'незадовільно' }
    ];
    const gradeScale = () => (state.gradeScale === '5' ? '5' : '100');
    function fiveRow(score) {
        const s = Number(score);
        return isNaN(s) ? null : (FIVE_SCALE.find(r => s >= r.min) || FIVE_SCALE[FIVE_SCALE.length - 1]);
    }
    function toFive(score) { const r = fiveRow(score); return r ? r.g : null; }
    function formatScore(val) {
        return (gradeScale() === '5' && typeof val === 'number') ? String(toFive(val)) : val;
    }
    // Розбір введеного значення: { value } або { error }
    function parseGradeInput(raw, scale) {
        const t = String(raw == null ? '' : raw).trim();
        if (/^н\/?б$/i.test(t)) return { value: 'Н/Б' };
        if (!/^\d+([.,]\d+)?$/.test(t)) return { error: scale === '5' ? 'Введіть оцінку 2–5 або Н/Б' : 'Введіть бал 0–100 або Н/Б' };
        const n = Math.round(parseFloat(t.replace(',', '.')));
        if (scale === '5') {
            const row = FIVE_SCALE.find(r => r.g === n);
            return row ? { value: row.eq } : { error: 'Оцінка за 5-бальною шкалою — від 2 до 5' };
        }
        return n >= 0 && n <= 100 ? { value: n } : { error: 'Бал має бути від 0 до 100' };
    }
    function setGradeScale(scale) {
        state.gradeScale = scale === '5' ? '5' : '100';
        saveStateToStorage();
        renderJournal();
    }
    function renderScaleControls() {
        const on = 'bg-brand-700 text-white', off = 'bg-white text-slate-700 hover:bg-slate-100';
        ['100', '5'].forEach(k => {
            const b = document.getElementById('scale-btn-' + k);
            if (!b) return;
            const active = gradeScale() === k;
            b.className = 'px-3 py-2 ' + (active ? on : off);
            b.setAttribute('aria-pressed', String(active));
        });
        const lg = document.getElementById('journal-scale-legend');
        if (lg) {
            const cls = { 5: 'bg-emerald-500', 4: 'bg-blue-500', 3: 'bg-amber-500', 2: 'bg-rose-500' };
            lg.innerHTML = '<span class="font-bold uppercase">Відповідність шкал:</span>' + FIVE_SCALE.map((r, i) => {
                const max = i === 0 ? 100 : FIVE_SCALE[i - 1].min - 1;
                return `<span class="inline-flex items-center gap-1.5"><span class="inline-block px-2 py-0.5 rounded text-white font-bold ${cls[r.g]}">${r.g}</span>${r.min}–${max} · ${r.label}</span>`;
            }).join('');
        }
    }
    function gradeModalPresets() {
        return gradeScale() === '5'
            ? [[5, 'emerald'], [4, 'blue'], [3, 'amber'], [2, 'rose'], ['Н/Б', 'slate']]
            : [[100, 'emerald'], [90, 'blue'], [75, 'amber'], ['Н/Б', 'rose']];
    }
    function updateGradeHint() {
        const hint = document.getElementById('modal-grade-hint');
        const input = document.getElementById('modal-grade-input');
        if (!hint || !input) return;
        const p = parseGradeInput(input.value, gradeScale());
        if (p.error) { hint.textContent = input.value.trim() ? p.error : ''; return; }
        if (p.value === 'Н/Б') { hint.textContent = 'Відсутній на занятті'; return; }
        const row = fiveRow(p.value);
        hint.textContent = gradeScale() === '5'
            ? `Збережеться як ${p.value} з 100 (еквівалент оцінки «${row.label}»)`
            : `За 5-бальною шкалою: ${row.g} · ${row.label}`;
    }
    function refreshGradeModalUI() {
        const five = gradeScale() === '5';
        const label = document.getElementById('modal-grade-label');
        if (label) label.textContent = five ? 'Оцінка (2–5) або статус Н/Б:' : 'Бал (0-100) або статус Н/Б:';
        const box = document.getElementById('modal-grade-presets');
        if (box) {
            box.className = `grid ${five ? 'grid-cols-5' : 'grid-cols-4'} gap-1.5 text-xs font-bold`;
            box.innerHTML = gradeModalPresets().map(([v, c]) =>
                `<button type="button" onclick="setGradePreset(${typeof v === 'number' ? v : `'${v}'`})" class="py-1.5 bg-${c}-900 text-${c}-200 rounded-lg">${v}</button>`).join('');
        }
    }

    function renderJournal() {
        const headerRow = document.getElementById('journal-table-header');
        if (!headerRow) return;
        syncJournalControls();
        renderScaleControls();
        const jt = journalTopics();

        headerRow.innerHTML = `
            <th class="p-3 text-center sticky-col-1 bg-slate-900 z-20 border-r border-slate-800">№</th>
            <th class="p-3 min-w-[180px] sm:min-w-[200px] sticky-col-2 bg-slate-900 z-20 border-r border-slate-800">ПІБ Студента</th>
        `;

        jt.forEach(t => {
            const th = document.createElement('th');
            th.className = "p-3 text-center min-w-[110px] border-r border-slate-800 relative group";
            th.innerHTML = `
                <div class="flex items-center justify-between text-[11px] font-bold text-amber-400 mb-0.5">
                    <span>🧪 ${t.date}</span>
                    <button onclick="deleteTopic('${t.id}')" title="Вилучити" class="text-rose-400 opacity-0 group-hover:opacity-100"><i class="fa-solid fa-trash text-[10px]"></i></button>
                </div>
                <div class="text-[10px] font-semibold text-slate-200 truncate max-w-[120px]">${t.title}</div>
            `;
            headerRow.appendChild(th);
        });

        headerRow.innerHTML += `<th class="p-3 text-center min-w-[90px] bg-brand-900 font-bold">Підсумок</th>`;

        const tbody = document.getElementById('journal-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';

        const list = state.studentsData[state.selectedGroup] || [];
        list.forEach((st, idx) => {
            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 border-b border-slate-200";

            let sum = 0, count = 0;
            jt.forEach(t => {
                const sc = st.scores ? st.scores[t.id] : null;
                if (typeof sc === 'number') { sum += sc; count++; }
            });
            const avg = count > 0 ? Math.round(sum / count) : 0;

            let rowHtml = `
                <td class="p-3 text-center text-xs font-bold text-slate-400 sticky-col-1 bg-white border-r">${idx + 1}</td>
                <td class="p-3 sticky-col-2 bg-white border-r">
                    <div class="font-bold text-slate-900 text-xs sm:text-sm truncate max-w-[170px] sm:max-w-none">${jpEsc(st.name)}</div>
                    <div class="text-[10px] text-slate-400">Книжка: ${jpEsc(st.book)}</div>
                </td>
            `;

            jt.forEach(t => {
                const val = st.scores && st.scores[t.id] !== undefined ? st.scores[t.id] : '-';
                rowHtml += `
                    <td onclick="openGradeModal('${state.selectedGroup}', ${st.id}, '${t.id}')" class="p-2 text-center border-r cursor-pointer hover:bg-amber-50">
                        <span class="inline-block px-2.5 py-1 rounded-lg text-xs ${getScoreBadgeClass(val)}" title="${typeof val === 'number' ? (gradeScale() === '5' ? val + ' з 100' : toFive(val) + ' · ' + fiveRow(val).label) : ''}">${formatScore(val)}</span>
                    </td>
                `;
            });

            const five = count > 0 ? toFive(avg) : '–';
            rowHtml += gradeScale() === '5'
                ? `<td class="p-3 text-center font-extrabold text-slate-900">${five}<div class="text-[10px] font-semibold text-slate-400">${count > 0 ? avg : '–'}/100</div></td>`
                : `<td class="p-3 text-center font-extrabold text-slate-900">${avg}<div class="text-[10px] font-semibold text-slate-400">${five} (5-бал.)</div></td>`;
            tr.innerHTML = rowHtml;
            tbody.appendChild(tr);
        });
    }

    function openGradeModal(groupKey, studentId, topicId) {
        const list = state.studentsData[groupKey] || [];
        const student = list.find(s => s.id === studentId);
        const topic = state.topics.find(t => t.id === topicId);
        if (!student || !topic) return;

        state.editingCell = { groupKey, studentId, topicId };
        if (document.getElementById('modal-student-name')) document.getElementById('modal-student-name').innerText = student.name;
        if (document.getElementById('modal-task-name')) document.getElementById('modal-task-name').innerText = topic.title;
        refreshGradeModalUI();
        const cur = student.scores[topicId];
        if (document.getElementById('modal-grade-input')) document.getElementById('modal-grade-input').value = typeof cur === 'number' ? (gradeScale() === '5' ? toFive(cur) : cur) : (cur === 'Н/Б' ? 'Н/Б' : '');
        updateGradeHint();

        const modal = document.getElementById('modal-grade');
        if (modal) { modal.classList.remove('hidden'); setTimeout(() => modal.classList.remove('opacity-0'), 10); }
    }

    function setGradePreset(val) {
        if (document.getElementById('modal-grade-input')) document.getElementById('modal-grade-input').value = val;
        updateGradeHint();
    }

    function closeGradeModal() {
        const modal = document.getElementById('modal-grade');
        if (modal) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
        state.editingCell = null;
    }

    function saveGradeModal() {
        if (!state.editingCell) return;
        const parsed = parseGradeInput(document.getElementById('modal-grade-input')?.value, gradeScale());
        if (parsed.error) { showToast(parsed.error, 'error'); return; }
        const { groupKey, studentId, topicId } = state.editingCell;
        const list = state.studentsData[groupKey] || [];
        const student = list.find(s => s.id === studentId);

        if (student) {
            student.scores[topicId] = parsed.value;
            saveStateToStorage();
            renderJournal();
            closeGradeModal();
            showToast('Оцінку збережено!', 'success');
        }
    }

    function renderStudentPersonalGrades() {
        const container = document.getElementById('student-grades-detail');
        if (!container) return;
        container.innerHTML = '';
        const student = (state.currentUser && state.currentUser.role === 'student')
            ? findStudentById(state.currentUser.id) || state.studentsData['K-31'][4]
            : state.studentsData['K-31'][4];

        if (document.getElementById('student-view-name')) document.getElementById('student-view-name').innerText = student.name;
        if (document.getElementById('student-view-book')) document.getElementById('student-view-book').innerText = student.book;

        let sum = 0, count = 0;
        state.topics.forEach((t) => {
            const val = student.scores[t.id] || '-';
            if (typeof val === 'number') { sum += val; count++; }

            const item = document.createElement('div');
            item.className = "py-3 flex items-center justify-between";
            item.innerHTML = `
                <div>
                    <div class="font-bold text-slate-800 text-sm">🧪 ${t.title} (${t.date})</div>
                    <div class="text-xs text-slate-400">Викладач: Гаркот Т.</div>
                </div>
                <span class="px-3 py-1 rounded-lg text-xs ${getScoreBadgeClass(val)}">${val} балів${typeof val === 'number' ? ' · ' + toFive(val) + ' (5-бал.)' : ''}</span>
            `;
            container.appendChild(item);
        });

        const avg = count > 0 ? (sum / count).toFixed(1) : 0;
        if (document.getElementById('student-stat-avg')) document.getElementById('student-stat-avg').innerText = avg;
        if (document.getElementById('student-stat-count')) document.getElementById('student-stat-count').innerText = `${count} / ${state.topics.length}`;

        renderStudentBadges();
        calculateWhatIf();
    }

    function renderStudentBadges() {
        const grid = document.getElementById('student-badges-grid');
        if (!grid) return;
        const badges = [
            { icon: 'fa-code', title: 'Flexbox Master', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
            { icon: 'fa-bolt', title: 'JS Speed Coder', color: 'bg-amber-100 text-amber-800 border-amber-300' },
            { icon: 'fa-circle-check', title: '100% Attendance', color: 'bg-blue-100 text-blue-800 border-blue-300' },
            { icon: 'fa-star', title: 'Top 5% Student', color: 'bg-purple-100 text-purple-800 border-purple-300' },
            { icon: 'fa-brands fa-github', title: 'Git Pro', color: 'bg-slate-100 text-slate-800 border-slate-300' }
        ];
        grid.innerHTML = badges.map(b => `
            <div class="p-3 rounded-xl border ${b.color} text-center flex flex-col items-center justify-center space-y-1">
                <i class="fa-solid ${b.icon} text-lg"></i>
                <span class="text-[11px] font-bold">${b.title}</span>
            </div>
        `).join('');
    }

    function calculateWhatIf() {
        const slider = document.getElementById('whatif-exam-slider');
        const targetSelect = document.getElementById('whatif-target-select');
        const examValEl = document.getElementById('whatif-exam-val');
        const resultScoreEl = document.getElementById('whatif-result-score');
        const resultAdviceEl = document.getElementById('whatif-result-advice');

        if (!slider || !targetSelect || !resultScoreEl) return;

        const examScore = parseInt(slider.value, 10);
        if (examValEl) examValEl.innerText = `${examScore} балів`;

        const student = (state.currentUser && state.currentUser.role === 'student')
            ? findStudentById(state.currentUser.id) || state.studentsData['K-31'][4]
            : state.studentsData['K-31'][4];

        let sum = 0, count = 0;
        if (student && student.scores) {
            state.topics.forEach(t => {
                const sc = student.scores[t.id];
                if (typeof sc === 'number') { sum += sc; count++; }
            });
        }
        const currentAvg = count > 0 ? (sum / count) : 88.5;

        const predicted = (currentAvg * 0.7 + examScore * 0.3).toFixed(1);
        resultScoreEl.innerText = `${predicted} / 100`;

        const targetScore = parseInt(targetSelect.value, 10);
        if (predicted >= targetScore) {
            if (resultAdviceEl) {
                resultAdviceEl.innerText = `Мета досягнута! (${getEctsGradeText(predicted)})`;
                resultAdviceEl.className = "text-xs text-emerald-400 font-bold";
            }
        } else {
            const needed = Math.ceil((targetScore - currentAvg * 0.7) / 0.3);
            if (resultAdviceEl) {
                resultAdviceEl.innerText = needed <= 100 
                    ? `Потрібно не менше ${needed} балів`
                    : `Максимальний рівень обмежено`;
                resultAdviceEl.className = "text-xs text-amber-400 font-bold";
            }
        }
    }

    function exportStateJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `teacher_portal_backup_${new Date().toISOString().slice(0,10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast('Резервну копію збережено! 📥', 'success');
    }

    function triggerImportJSON() {
        const fileInput = document.getElementById('import-json-file');
        if (fileInput) fileInput.click();
    }

    function importStateJSON(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const imported = JSON.parse(e.target.result);
                if (imported && typeof imported === 'object') {
                    state = { ...defaultState, ...imported };
                    saveStateToStorage();
                    initApp();
                    showToast('Дані успішно відновлено! 📤', 'success');
                }
            } catch (err) { showToast('Невірний формат JSON', 'error'); }
        };
        reader.readAsText(file);
    }

    function exportJournalCSV() {
        const groupKey = state.selectedGroup || 'K-31';
        const students = state.studentsData[groupKey] || [];
        let csv = "№,ПІБ,Залікова книжка," + journalTopics().map(t => `"${t.title.replace(/"/g, '""')}"`).join(",") + ",Підсумок,Оцінка (5-бальна)\n";

        students.forEach((st, idx) => {
            let sum = 0, count = 0;
            const topicScores = journalTopics().map(t => {
                const sc = st.scores ? st.scores[t.id] : '-';
                if (typeof sc === 'number') { sum += sc; count++; }
                return sc !== undefined ? sc : '-';
            });
            const avg = count > 0 ? Math.round(sum / count) : 0;
            csv += `${idx + 1},"${st.name}","${st.book}",` + topicScores.join(",") + `,${avg},${count > 0 ? toFive(avg) : ''}\n`;
        });

        const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `journal_${groupKey}_${((getActiveJournal()||{}).subject||'').replace(/[^\p{L}\p{N}]+/gu,'_')}_${new Date().toISOString().slice(0,10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Журнал групи ${groupKey} експортовано!`, 'success');
    }

    function generateAndOpenReport() {
        switchTab('reports');
        renderReports();
        showToast('Відомість Н-5.01 успішно сформовано!', 'success');
    }

    function renderReports() {
        syncJournalControls();
        const groupSelect = document.getElementById('report-group-select');
        const groupKey = groupSelect ? groupSelect.value : (state.selectedGroup || 'K-31');
        const students = state.studentsData[groupKey] || [];
        const tbody = document.getElementById('report-table-body');
        if (!tbody) return;

        tbody.innerHTML = '';
        let excelCount = 0, goodCount = 0, satCount = 0, fxCount = 0;

        students.forEach((st, idx) => {
            let sum = 0, count = 0;
            state.topics.forEach(t => {
                const sc = st.scores ? st.scores[t.id] : null;
                if (typeof sc === 'number') { sum += sc; count++; }
            });
            const avg = count > 0 ? Math.round(sum / count) : 0;
            const ectsText = getEctsGradeText(avg);

            if (avg >= 90) excelCount++;
            else if (avg >= 75) goodCount++;
            else if (avg >= 60) satCount++;
            else fxCount++;

            const tr = document.createElement('tr');
            tr.className = "text-center border-b border-slate-900 text-xs hover:bg-slate-50";
            tr.innerHTML = `
                <td class="border border-slate-900 p-2 font-bold">${idx + 1}</td>
                <td class="border border-slate-900 p-2 text-left font-semibold">${st.name}</td>
                <td class="border border-slate-900 p-2 font-mono">${st.book}</td>
                <td class="border border-slate-900 p-2 font-extrabold text-slate-900">${avg}</td>
                <td class="border border-slate-900 p-2 font-bold">${ectsText}</td>
                <td class="border border-slate-900 p-2 text-slate-400 italic">підпис роздруковано</td>
            `;
            tbody.appendChild(tr);
        });

        if (document.getElementById('stat-excel')) document.getElementById('stat-excel').innerText = excelCount;
        if (document.getElementById('stat-good')) document.getElementById('stat-good').innerText = goodCount;
        if (document.getElementById('stat-sat')) document.getElementById('stat-sat').innerText = satCount;
        if (document.getElementById('report-date-str')) {
            const today = new Date();
            document.getElementById('report-date-str').innerText = today.toLocaleDateString('uk-UA', { day: '2-digit', month: 'long', year: 'numeric' });
        }
    }

    function exportReportCSV() {
        const groupSelect = document.getElementById('report-group-select');
        const groupKey = groupSelect ? groupSelect.value : (state.selectedGroup || 'K-31');
        const students = state.studentsData[groupKey] || [];
        let csv = "№,ПІБ,Залікова книжка,Бал (100),Оцінка ECTS\n";

        students.forEach((st, idx) => {
            let sum = 0, count = 0;
            state.topics.forEach(t => {
                const sc = st.scores ? st.scores[t.id] : null;
                if (typeof sc === 'number') { sum += sc; count++; }
            });
            const avg = count > 0 ? Math.round(sum / count) : 0;
            csv += `${idx + 1},"${st.name}","${st.book}",${avg},"${getEctsGradeText(avg)}"\n`;
        });

        const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${groupKey}_form_H5.01_${new Date().toISOString().slice(0,10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Відомість групи ${groupKey} експортовано у CSV!`, 'success');
    }

    const AI_PROMPT_TEMPLATES = {
        lab_review: "Проведи детальний рецензійний розбір лабораторної роботи студента на тему 'CSS Flexbox & Responsive Layouts'. Вкажи сильні сторони, можливі помилки у вирівнюванні та дай 3 поради з рефакторингу коду.",
        quiz_gen: "Створи 3 тестові питання з теми 'CSS Flexbox & UI/UX' для групи К-31.\nОБОВ'ЯЗКОВО наприкінці відповіді додай блок коду JSON для системи:\n```json\n{\n  \"test\": {\n    \"title\": \"Тест: CSS Flexbox & UI/UX\",\n    \"discipline\": \"Веб-програмування та UI/UX\",\n    \"duration\": 15,\n    \"questions\": [\n      {\n        \"q\": \"Яка CSS-властивість вмикає Flexbox?\",\n        \"opts\": [\"display: flex;\", \"position: absolute;\", \"display: grid;\", \"float: left;\"],\n        \"correct\": 0\n      },\n      {\n        \"q\": \"Як вирівняти елементи вздовж головної осі?\",\n        \"opts\": [\"align-items\", \"justify-content\", \"flex-direction\", \"flex-wrap\"],\n        \"correct\": 1\n      },\n      {\n        \"q\": \"Яке значення flex-direction є за замовчуванням?\",\n        \"opts\": [\"row\", \"column\", \"row-reverse\", \"column-reverse\"],\n        \"correct\": 0\n      }\n    ]\n  }\n}\n```",
        flashcards_gen: "Створи 4 флеш-картки з ключовими термінами з теми 'JavaScript Async/Await & Promises'.\nОБОВ'ЯЗКОВО наприкінці відповіді додай блок коду JSON для тренажера:\n```json\n{\n  \"flashcards\": [\n    { \"q\": \"Що таке Promise в JavaScript?\", \"a\": \"Об'єкт, що представляє майбутнє завершення асинхронної операції.\" },\n    { \"q\": \"Що повертає async-функція?\", \"a\": \"Async-функція завжди повертає об'єкт Promise.\" },\n    { \"q\": \"Для чого потрібен блок try...catch?\", \"a\": \"Для перехоплення та обробки помилок в асинхронному коді.\" },\n    { \"q\": \"Що робить метод Promise.all()?\", \"a\": \"Очікує виконання всіх промісів з масиву або відхилення першого.\" }\n  ]\n}\n```",
        code_debug: "Проаналізуй код та запропонуй покращення продуктивності та доступності (WCAG): \n```js\nfunction loadData() {\n  fetch('/api/data').then(res => res.json()).then(data => {\n    document.getElementById('list').innerHTML = data.map(item => '<div>' + item.name + '</div>').join('');\n  });\n}\n```",
        inp_plan: "Склади покроковий індивідуальний план ліквідації заборгованості з дисципліни 'Веб-програмування' для студента, який пропустив теми CSS Grid та Event Handling. Включи терміни та практичні завдання.",
        diff_task: "Розроби 3 рівня диференційованого практичного завдання на тему 'HTML5 Canvas & Анімація' (Базовий рівень, Середній, Поглиблений/Advanced) з чіткими критеріями оцінювання."
    };

    function useAiPrompt(promptKey) {
        const promptText = AI_PROMPT_TEMPLATES[promptKey];
        if (promptText) {
            const textarea = document.getElementById('ai-custom-prompt');
            if (textarea) textarea.value = promptText;
            executeAiGeneration(promptText);
        }
    }

    function generateCustomAiResponse() {
        const textarea = document.getElementById('ai-custom-prompt');
        const promptText = textarea ? textarea.value.trim() : '';
        if (!promptText) {
            showToast('Будь ласка, введіть свій запит', 'error');
            return;
        }
        executeAiGeneration(promptText);
    }

    function appendTopicTag(tag) {
        const textarea = document.getElementById('ai-custom-prompt');
        if (textarea) {
            textarea.value = (textarea.value ? textarea.value + ' ' : '') + `[Тема: ${tag}]`;
            textarea.focus();
        }
    }

    async function fetchGeminiAiResponse(userPrompt) {
        const apiKey = "";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

        const tone = document.getElementById('ai-tone-select')?.value || 'pedagogical';
        const level = document.getElementById('ai-level-select')?.value || 'advanced';
        const useGrounding = document.getElementById('ai-grounding-toggle')?.checked || false;

        const systemPrompt = `Ти — світового рівня ШІ-педагогічний асистент та експерт з IT-освіти у ВСП «Стрийський фаховий коледж ЛНУП».
Твоя мета — допомагати викладачеві (Гаркот Т.) готувати якісні навчальні матеріали, аналізувати код студентів, розробляти тести та методичні рекомендації.

Параметри відповіді:
- Обраний тон: ${tone}
- Цільовий рівень студентів: ${level}
- Мова відповіді: Українська
- Форматування: Використовуй чіткі заголовки, списки, виділення важливих термінів та оформлюй код у кодові блоки. Будь максимально професійним, корисним і педагогічно коректним.`;

        const payload = {
            contents: [{ parts: [{ text: userPrompt }] }],
            systemInstruction: {
                parts: [{ text: systemPrompt }]
            }
        };

        if (useGrounding) {
            payload.tools = [{ "google_search": {} }];
        }

        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status}`);
            }

            const result = await response.json();
            const candidate = result.candidates?.[0];

            if (candidate && candidate.content?.parts?.[0]?.text) {
                const text = candidate.content.parts[0].text;
                let sources = [];
                const groundingMetadata = candidate.groundingMetadata;
                if (groundingMetadata && groundingMetadata.groundingAttributions) {
                    sources = groundingMetadata.groundingAttributions
                        .map(attr => ({
                            uri: attr.web?.uri,
                            title: attr.web?.title
                        }))
                        .filter(s => s.uri && s.title);
                }
                return { text, sources };
            } else {
                throw new Error("Некоректна структура відповіді від API");
            }
        } catch (err) {
            console.warn("Gemini API call failed or offline, fallback to local generation engine:", err);
            return {
                text: `[Педагогічна відповідь Асистента (Offline Mode)]\n\nЗапит: ${userPrompt}\n\n1. Основний аналіз:\n- Матеріал відповідає вимогам навчальної програми ВСП «Стрийський фаховий коледж ЛНУП».\n- Рекомендовано акцентувати увагу на практичному застосуванні коду.\n\n\`\`\`json\n{\n  "test": {\n    "title": "Тест: CSS Flexbox & UI/UX",\n    "discipline": "Веб-програмування та UI/UX",\n    "duration": 15,\n    "questions": [\n      {\n        "q": "Яка CSS-властивість вмикає Flexbox?",\n        "opts": ["display: flex;", "position: absolute;", "display: grid;", "float: left;"],\n        "correct": 0\n      }\n    ]\n  },\n  "flashcards": [\n    {\n      "q": "Що таке Flexbox?",\n      "a": "Одномерная модель макета CSS для распределения пространства между элементами."\n    }\n  ]\n}\n\`\`\``,
                sources: []
            };
        }
    }

    function formatMarkdownToHtml(markdownText) {
        let html = markdownText
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        // Code blocks
        html = html.replace(/```(?:[a-z]+)?\n([\s\S]*?)```/g, (match, code) => {
            return `<pre class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 font-mono text-xs text-amber-300 overflow-x-auto my-2"><code>${code}</code></pre>`;
        });

        // Inline code
        html = html.replace(/`([^`]+)`/g, '<code class="bg-slate-800 text-amber-300 font-mono px-1.5 py-0.5 rounded text-[11px]">$1</code>');

        // Bold
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-extrabold text-amber-400">$1</strong>');

        // Headers
        html = html.replace(/^### (.*$)/gim, '<h4 class="font-bold text-amber-400 text-sm mt-3 mb-1">$1</h4>');
        html = html.replace(/^## (.*$)/gim, '<h3 class="font-extrabold text-slate-100 text-base mt-4 mb-2 border-b border-slate-800 pb-1">$1</h3>');
        html = html.replace(/^# (.*$)/gim, '<h2 class="font-black text-amber-400 text-lg mt-4 mb-2">$1</h2>');

        // Bullet points
        html = html.replace(/^\s*[-*]\s+(.*$)/gim, '<li class="ml-4 list-disc text-slate-200">$1</li>');

        // Line breaks
        html = html.replace(/\n/g, '<br>');

        return html;
    }

    async function executeAiGeneration(promptText) {
        const overlay = document.getElementById('ai-loading-overlay');
        const outputEl = document.getElementById('ai-output-text');
        const sourcesContainer = document.getElementById('ai-sources-container');
        const sourcesList = document.getElementById('ai-sources-list');
        const btnTest = document.getElementById('ai-btn-create-test');
        const btnFlashcards = document.getElementById('ai-btn-create-flashcards');

        if (overlay) overlay.classList.remove('hidden');
        if (sourcesContainer) sourcesContainer.classList.add('hidden');
        if (btnTest) btnTest.classList.add('hidden');
        if (btnFlashcards) btnFlashcards.classList.add('hidden');
        latestAiStructuredData = { test: null, flashcards: null };

        const res = await fetchGeminiAiResponse(promptText);

        if (overlay) overlay.classList.add('hidden');

        if (outputEl) {
            outputEl.innerHTML = formatMarkdownToHtml(res.text);
        }

        // Parse embedded JSON if available for automatic system imports
        try {
            const jsonMatch = res.text.match(/```json\s*([\s\S]*?)\s*```/) || res.text.match(/\{[\s\S]*"test"[\s\S]*\}/) || res.text.match(/\{[\s\S]*"flashcards"[\s\S]*\}/);
            if (jsonMatch) {
                const jsonStr = jsonMatch[1] || jsonMatch[0];
                const parsed = JSON.parse(jsonStr);

                if (parsed.test) {
                    latestAiStructuredData.test = parsed.test;
                    if (btnTest) {
                        btnTest.classList.remove('hidden');
                        btnTest.innerHTML = `<i class="fa-solid fa-file-signature"></i> <span>🚀 Опублікувати як тест для К-31</span>`;
                    }
                }
                if (parsed.flashcards && Array.isArray(parsed.flashcards)) {
                    latestAiStructuredData.flashcards = parsed.flashcards;
                    if (btnFlashcards) {
                        btnFlashcards.classList.remove('hidden');
                        btnFlashcards.innerHTML = `<i class="fa-solid fa-layer-group"></i> <span>🎴 Імпортувати у Флеш-картки (${parsed.flashcards.length})</span>`;
                    }
                }
            }
        } catch (err) {
            console.log("No JSON data parsed from AI response", err);
        }

        if (res.sources && res.sources.length > 0 && sourcesContainer && sourcesList) {
            sourcesList.innerHTML = res.sources.map(s => `
                <a href="${s.uri}" target="_blank" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg text-[10px] font-mono underline truncate max-w-[200px]">
                    ${s.title || s.uri}
                </a>
            `).join('');
            sourcesContainer.classList.remove('hidden');
        }

        sounds.playSuccessChime();
        showToast('Матеріали згенеровано через Gemini 3 Flash! ✨', 'success');
    }

    function copyAiOutput() {
        const outputEl = document.getElementById('ai-output-text');
        if (!outputEl) return;
        const text = outputEl.innerText;
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
        showToast('Текст відповіді скопійовано у буфер!', 'success');
    }

    function speakAiOutput() {
        const outputEl = document.getElementById('ai-output-text');
        if (!outputEl || !speechSynth) return;
        stopSpeech();
        const text = outputEl.innerText.substring(0, 1000);
        const rateSelect = document.getElementById('tts-rate-select');
        const rate = parseFloat(rateSelect ? rateSelect.value : '1.0');
        currentUtterance = new SpeechSynthesisUtterance(text);
        currentUtterance.lang = 'uk-UA';
        currentUtterance.rate = rate;
        const voice = getUkrainianVoice();
        if (voice) currentUtterance.voice = voice;
        speechSynth.speak(currentUtterance);
        showToast('Озвучення відповіді розпочато 🔊', 'info');
    }

    function downloadAiOutputText() {
        const outputEl = document.getElementById('ai-output-text');
        if (!outputEl) return;
        const blob = new Blob([outputEl.innerText], { type: 'text/plain;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai_response_${new Date().toISOString().slice(0,10)}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Файл .txt завантажено!', 'success');
    }

    function saveAiOutputToNotes() {
        const outputEl = document.getElementById('ai-output-text');
        if (!outputEl) return;
        state.notifications.unshift({
            title: '📌 Збережений конспект ШІ',
            text: outputEl.innerText.substring(0, 100) + '...',
            date: 'Щойно'
        });
        saveStateToStorage();
        renderNotifications();
        showToast('Конспект збережено у сповіщення!', 'success');
    }

    function startStudentTest(testId) {
        const test = state.tests.find(t => t.id === testId);
        if (!test) return;
        state.currentTestRun = test;

        const quizTitle = document.getElementById('quiz-title');
        const quizDiscipline = document.getElementById('quiz-discipline');
        const quizForm = document.getElementById('form-take-quiz');

        if (quizTitle) quizTitle.innerText = test.title;
        if (quizDiscipline) quizDiscipline.innerText = `Дисципліна: ${test.discipline}`;

        if (quizForm) {
            quizForm.innerHTML = test.questions.map((q, idx) => `
                <div class="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    <div class="font-bold text-slate-900 text-sm">${idx + 1}. ${q.q}</div>
                    <div class="space-y-1 text-xs">
                        ${q.opts.map((opt, oIdx) => `
                            <label class="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-brand-500">
                                <input type="radio" name="q_${idx}" value="${oIdx}" class="accent-brand-600">
                                <span class="font-medium text-slate-800">${opt}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
            `).join('');
        }

        const modal = document.getElementById('modal-take-quiz');
        if (modal) { modal.classList.remove('hidden'); setTimeout(() => modal.classList.remove('opacity-0'), 10); }
    }

    function closeQuizModal() {
        const modal = document.getElementById('modal-take-quiz');
        if (modal) { modal.classList.add('opacity-0'); setTimeout(() => modal.classList.add('hidden'), 200); }
        state.currentTestRun = null;
    }

    function submitStudentQuiz(e) {
        if (e) e.preventDefault();
        if (!state.currentTestRun) return;

        let score = 0;
        const test = state.currentTestRun;
        test.questions.forEach((q, idx) => {
            const selected = document.querySelector(`input[name="q_${idx}"]:checked`);
            if (selected && parseInt(selected.value, 10) === q.correct) {
                score++;
            }
        });

        const pct = Math.round((score / test.questions.length) * 100);
        closeQuizModal();
        sounds.playSuccessChime();
        showToast(`Тест завершено! Ваш результат: ${pct} балів (${score}/${test.questions.length})`, 'success');
    }

    function openCreateTestModal() {
        const title = prompt('Введіть назву нового тесту:');
        if (!title) return;
        const newTest = {
            id: 't-' + Date.now(),
            title: title,
            discipline: 'Веб-програмування та UI/UX',
            duration: 15,
            questions: [
                { q: 'Який тег використовується для створення заголовка першого рівня?', opts: ['<h1>', '<head>', '<title>', '<header>'], correct: 0 }
            ]
        };
        state.tests.push(newTest);
        saveStateToStorage();
        renderTeacherTests();
        showToast('Тест успішно створено!', 'success');
    }

    function saveAiOutputAsTest() {
        if (!latestAiStructuredData.test) {
            showToast('Немає структурованого тесту для збереження', 'error');
            return;
        }
        const testData = latestAiStructuredData.test;
        const newTestId = 't-' + Date.now();
        const newTest = {
            id: newTestId,
            title: testData.title || 'Згенерований ШІ Тест',
            discipline: testData.discipline || 'Веб-програмування та UI/UX',
            duration: testData.duration || 15,
            questions: testData.questions || []
        };

        state.tests.push(newTest);

        // Automatically issue assignment for group K-31
        const newAssignId = 'a-' + Date.now();
        state.assignments.push({
            id: newAssignId,
            testId: newTestId,
            targetType: 'group',
            targetVal: 'K-31',
            deadline: '2026-12-05 23:59',
            doneCount: 0,
            avgScore: 0
        });

        state.notifications.unshift({
            title: '🚀 Новий ШІ Тест призначено',
            text: `Видано тест "${newTest.title}" для групи К-31`,
            date: 'Щойно'
        });

        saveStateToStorage();
        renderNotifications();
        sounds.playSuccessChime();
        showToast(`Тест "${newTest.title}" опубліковано та видано для К-31! 🚀`, 'success');
        switchTab('tests');
    }

    function saveAiOutputAsFlashcards() {
        if (!latestAiStructuredData.flashcards || !Array.isArray(latestAiStructuredData.flashcards)) {
            showToast('Немає флеш-карток для збереження', 'error');
            return;
        }
        const cards = latestAiStructuredData.flashcards;
        let addedCount = 0;
        cards.forEach(c => {
            if (c.q && c.a) {
                state.flashcards.push({
                    id: Date.now() + Math.floor(Math.random() * 1000),
                    q: c.q,
                    a: c.a
                });
                addedCount++;
            }
        });

        state.notifications.unshift({
            title: '🎴 Імпортовано нові флеш-картки',
            text: `Додано ${addedCount} флеш-карток з ШІ-Асистента`,
            date: 'Щойно'
        });

        saveStateToStorage();
        renderNotifications();
        sounds.playSuccessChime();
        showToast(`Успішно імпортовано ${addedCount} флеш-карток у тренажер! 🎴`, 'success');
        switchTab('flashcards');
    }

    function renderTeacherTests() {
        const grid = document.getElementById('teacher-tests-grid');
        if (!grid) return;
        grid.innerHTML = '';

        if (state.tests.length === 0) {
            grid.innerHTML = `<div class="col-span-full text-center text-slate-400 py-8 italic">Немає створених тестів</div>`;
            return;
        }

        state.tests.forEach(test => {
            const assigned = state.assignments.filter(a => a.testId === test.id);
            const card = document.createElement('div');
            card.className = "bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow";
            card.innerHTML = `
                <div>
                    <div class="flex justify-between items-center mb-2">
                        <span class="text-xs font-bold bg-brand-50 text-brand-700 px-2.5 py-0.5 rounded border border-brand-200">${test.discipline}</span>
                        <span class="text-xs text-slate-400 font-mono"><i class="fa-solid fa-clock"></i> ${test.duration} хв</span>
                    </div>
                    <h4 class="font-extrabold text-slate-900 text-base mb-1">${test.title}</h4>
                    <p class="text-xs text-slate-500 mb-4 font-medium">Питань: <strong class="text-slate-800">${test.questions.length}</strong> | Призначень: <strong class="text-emerald-600">${assigned.length}</strong></p>
                </div>

                <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button onclick="quickAssignTest('${test.id}')" class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow flex items-center justify-center gap-1.5">
                        <i class="fa-solid fa-paper-plane"></i> <span>Видати для К-31</span>
                    </button>
                    <button onclick="deleteTest('${test.id}')" title="Вилучити тест" class="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                        <i class="fa-solid fa-trash text-sm"></i>
                    </button>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function quickAssignTest(testId) {
        const test = state.tests.find(t => t.id === testId);
        if (!test) return;
        state.assignments.push({
            id: 'a-' + Date.now(),
            testId: testId,
            targetType: 'group',
            targetVal: 'K-31',
            deadline: '2026-12-05 23:59',
            doneCount: 0,
            avgScore: 0
        });
        saveStateToStorage();
        renderTeacherTests();
        showToast(`Тест "${test.title}" видано для групи К-31! 🚀`, 'success');
    }

    function deleteTest(testId) {
        state.tests = state.tests.filter(t => t.id !== testId);
        state.assignments = state.assignments.filter(a => a.testId !== testId);
        saveStateToStorage();
        renderTeacherTests();
        showToast('Тест вилучено', 'info');
    }

    function renderStudentTests() {
        const listContainer = document.getElementById('student-assigned-tests-list');
        if (!listContainer) return;
        listContainer.innerHTML = '';

        const studentGroup = (state.currentUser && state.currentUser.group) || 'K-31';
        const relevantAssignments = state.assignments.filter(a => a.targetVal === studentGroup || a.targetType === 'all');

        if (relevantAssignments.length === 0) {
            listContainer.innerHTML = `<div class="col-span-full text-center text-slate-400 py-8 italic">Немає активних призначених тестів</div>`;
            return;
        }

        relevantAssignments.forEach(assign => {
            const test = state.tests.find(t => t.id === assign.testId);
            if (!test) return;

            const card = document.createElement('div');
            card.className = "bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow";
            card.innerHTML = `
                <div>
                    <div class="flex justify-between items-center mb-2">
                        <span class="text-xs font-bold bg-amber-400/20 text-amber-900 px-2.5 py-0.5 rounded border border-amber-400/30">${test.discipline}</span>
                        <span class="text-xs font-mono font-bold text-rose-600"><i class="fa-solid fa-hourglass-half"></i> До: ${assign.deadline}</span>
                    </div>
                    <h4 class="font-extrabold text-slate-900 text-base mb-1">${test.title}</h4>
                    <div class="text-xs text-slate-500 mb-4 space-y-1">
                        <div>Кількість питань: <strong>${test.questions.length}</strong></div>
                        <div>Час на виконання: <strong>${test.duration} хвилин</strong></div>
                    </div>
                </div>

                <div class="pt-3 border-t border-slate-100">
                    <button onclick="startStudentTest('${test.id}')" class="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs rounded-xl transition-all shadow flex items-center justify-center gap-2">
                        <i class="fa-solid fa-play"></i> <span>Розпочати онлайн-тест</span>
                    </button>
                </div>
            `;
            listContainer.appendChild(card);
        });
    }

    function updateCertificatePreview() {
        const select = document.getElementById('cert-student-select');
        if (select) {
            if (select.children.length === 0) {
                select.innerHTML = (state.studentsData['K-31'] || []).map(s => `<option value="${s.id}">${s.name}</option>`).join('');
            }
            const stId = parseInt(select.value, 10);
            const st = (state.studentsData['K-31'] || []).find(s => s.id === stId) || state.studentsData['K-31'][4];
            if (document.getElementById('cert-student-name')) document.getElementById('cert-student-name').innerText = st.name;
        }
    }

    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        let bg = 'bg-slate-900 text-white';
        if (type === 'success') bg = 'bg-emerald-900 text-emerald-50 border border-emerald-700';
        else if (type === 'error') bg = 'bg-rose-900 text-rose-50 border border-rose-700';

        toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-xs sm:text-sm font-semibold transition-all transform translate-y-2 opacity-0 ${bg}`;
        toast.innerHTML = `<i class="fa-solid fa-circle-info text-lg"></i> <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-y-2');
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    }

    function resetAppStateToDefault() {
        if (confirm('Скинути всі дані до початкових?')) {
            localStorage.removeItem(STORAGE_KEY);
            state = JSON.parse(JSON.stringify(defaultState));
            showToast('Дані скинуто!', 'info');
            initApp();
        }
    }

    function saveStateToStorage() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    }

    function loadStateFromStorage() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) state = { ...defaultState, ...JSON.parse(saved) };
            if (state.currentUser && state.currentUser.id === ACCOUNTS.teacher.id) state.currentUser = ACCOUNTS.teacher;
            seedGroupK41();
        } catch (e) {}
    }

    document.addEventListener('mousemove', (e) => {
        if (state.readingRuler) {
            const ruler = document.getElementById('reading-ruler');
            if (ruler) ruler.style.top = `${e.clientY - 19}px`;
        }
        if (state.readingSpotlight) {
            const spot = document.getElementById('reading-spotlight');
            if (spot) {
                spot.style.setProperty('--mouse-x', `${e.clientX}px`);
                spot.style.setProperty('--mouse-y', `${e.clientY}px`);
            }
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.altKey) {
            if (e.key.toLowerCase() === 'a') { e.preventDefault(); openAccessibilityModal(); }
            else if (e.key.toLowerCase() === 's') { e.preventDefault(); speakActiveSection(); }
            else if (e.key.toLowerCase() === 'r') { e.preventDefault(); toggleReadingRuler(); }
        } else if (e.key === 'Escape') {
            closeAccessibilityModal();
            closeGradeModal();
            closeNavMenus();
            closeAddTopicModal();
            ['modal-add-group','modal-add-student','modal-add-journal'].forEach(closeJpModal);
            closeBatchGradeModal();
            closeLoginModal();
            stopSpeech();
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        loadStateFromStorage();
        initApp();
    });
