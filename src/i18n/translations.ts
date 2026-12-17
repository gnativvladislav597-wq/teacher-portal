import { useEffect } from "react";
import type { PortalLang, TabId, UserRole } from "../types";

export const DISCIPLINE_EN: Record<string, string> = {
  "WEB-технології та WEB-дизайн": "Web Technologies & Web Design",
  "Вебтехнології та вебдизайн": "Web Technologies & Web Design",
  "Інформатика": "Computer Science",
  "Організація баз даних та знань": "Database & Knowledge Organization",
  "Загальна підготовка": "General Studies",
  "Загальний курс": "General Course",
  "Спеціальність 121 ПЗ": "Specialty 121 Software Engineering",
  "Комп’ютерні науки": "Computer Science",
  "ВСП «Стрийський фаховий коледж ЛНУП»": "Stryi Vocational College of LNUP",
  "ВСП «Стрийський фаховий коледж Львівського національного університету природокористування»":
    "Separate Structural Unit “Stryi Vocational College of Lviv National University of Nature Management”",
  "Кабінет №58": "Lab #58",
  "Каб. 58": "Lab #58",
  "Усі": "All",
};

export function localizeDiscipline(value: string | undefined, lang: PortalLang): string {
  if (!value) return "";
  if (lang === "ua") return value;
  return DISCIPLINE_EN[value] ?? value;
}

export function localizeRoleLabel(role: UserRole | undefined, lang: PortalLang, fallback?: string): string {
  if (lang === "ua") {
    if (fallback) return fallback;
    if (role === "teacher") return "Викладач";
    if (role === "student") return "Студент";
    if (role === "parent") return "Батьки";
    return "Гість";
  }
  if (role === "teacher") return "Lecturer";
  if (role === "student") return "Student";
  if (role === "parent") return "Parent";
  return "Guest";
}

export function localizeGroupLabel(groupCode: string, lang: PortalLang): string {
  if (lang === "ua") return groupCode;
  if (groupCode === "Усі") return "All";
  return groupCode.replace(/^К-/, "K-");
}

export function localizeTabTitle(tab: TabId, role: UserRole, lang: PortalLang): string {
  const mapUa: Record<TabId, string> = {
    dashboard: "Панель викладача",
    journal: "Електронний журнал",
    attendance: "Відвідуваність",
    homework: "Перевірка робіт",
    materials: "Матеріали та SQL",
    sandbox: "Code Sandbox",
    "web-labs": "Лабораторні WEB",
    tests: "Конструктор тестів",
    "student-tests": "Мої тести",
    "ai-assistant": role === "teacher" ? "ШІ-методист" : role === "parent" ? "ШІ-порадник" : "ШІ-тьютор",
    "lecture-polls": "Опитування лекцій (ШІ)",
    "my-grades": "Успішність та XP",
    timetable: "Розклад занять",
    calendar: "Академічний календар",
    flashcards: "Флеш-картки",
    capstone: "Курсові проєкти",
    reports: "Відомість Н-5.01",
    certificates: "Грамоти",
    plans: "Нормативні документи",
    "parent-portal": "Кабінет батьків",
    "teacher-profile": "Про викладача",
  };
  const mapEn: Record<TabId, string> = {
    dashboard: "Lecturer Dashboard",
    journal: "Gradebook Journal",
    attendance: "Attendance Matrix",
    homework: "Homework & Code Review",
    materials: "Materials & SQL Trainer",
    sandbox: "Code Sandbox",
    "web-labs": "Web Design Labs",
    tests: "Quiz Builder",
    "student-tests": "Assigned Quizzes",
    "ai-assistant": role === "teacher" ? "AI Methodologist" : role === "parent" ? "AI Parent Advisor" : "AI Course Tutor",
    "lecture-polls": "AI Lecture Polls & Reflections",
    "my-grades": "My Grades & XP",
    timetable: "Class Schedule",
    calendar: "Academic Calendar",
    flashcards: "Flashcards Trainer",
    capstone: "Capstone Projects",
    reports: "Grade Report N-5.01",
    certificates: "Honors Certificates",
    plans: "Syllabi & Documents",
    "parent-portal": "Parent Portal",
    "teacher-profile": "Lecturer Profile",
  };
  return (lang === "en" ? mapEn[tab] : mapUa[tab]) || (lang === "en" ? "Academic Space" : "Освітній простір");
}

// Comprehensive exact-phrase dictionary for 100% full-site UA -> EN translation
const EXACT_UA_TO_EN: Record<string, string> = {
  // Navigation & Shell
  "Освітній простір ЛНУП": "LNUP Academic Space",
  "Освітній простір": "Academic Space",
  "Коледж ЛНУП · Каб. 58": "LNUP College · Lab #58",
  "Огляд і навчання": "Overview & Learning",
  "Інтерактивні інструменти": "Interactive Tools",
  "Кафедра": "Department",
  "Моніторинг прогресу": "Progress Monitoring",
  "Підтримка та ресурси": "Support & Resources",
  "Навчання": "Studies",
  "Практика і ШІ": "Practice & AI",
  "Тренінг і профіль": "Training & Profile",
  "Огляд та календар": "Overview & Calendar",
  "Навчальний процес": "Academic Process",
  "Перевірка робіт та код": "Grading & Code Review",
  "Матеріали і документи": "Materials & Documents",
  "Швидкий перехід ролі": "Quick Role Switch",
  "Викладач": "Lecturer",
  "Студент": "Student",
  "Батьки": "Parent",
  "Гість": "Guest",
  "Пошук…": "Search…",
  "Хмара": "Cloud",
  "Доступність": "Accessibility",
  "Доступність (Alt+A)": "Accessibility (Alt+A)",
  "Увійти": "Sign in",
  "Гостьовий перегляд": "Guest view",
  "Увійти через Google або демо-кабінет": "Sign in with Google or demo account",
  "Синхронізовано з Firebase": "Synced with Firebase",
  "Локальна сесія": "Local session",
  "Запитати ШІ-тьютора": "Ask AI Tutor",
  "Озвучити сторінку": "Read Page Aloud",
  "Зупинити озвучення": "Stop Reading",
  "Підготовка голосу…": "Preparing voice…",
  "Озвучення сторінки": "Reading aloud",
  "Швидкість:": "Speed:",
  "Перейти до основного вмісту": "Skip to main content",

  // Common Buttons & Filters
  "Усі": "All",
  "Додати": "Add",
  "Зберегти": "Save",
  "Скасувати": "Cancel",
  "Закрити": "Close",
  "Готово": "Done",
  "Видалити": "Delete",
  "Редагувати": "Edit",
  "Скинути": "Reset",
  "Сьогодні": "Today",
  "Відкрити →": "Open →",
  "Надіслати": "Send",
  "Повторити запит": "Retry request",
  "Озвучити": "Read aloud",
  "Оновити": "Refresh",
  "Експорт CSV": "Export CSV",
  "Друк": "Print",
  "Друк звіту": "Print Report",
  "Друк переліку": "Print List",
  "Відкрити журнал": "Open Gradebook",
  "До журналу →": "To Gradebook →",
  "Перейти до розділу": "Go to section",
  "Контакти викладача": "Lecturer Contacts",
  "Календар подій →": "Events Calendar →",
  "Відкрити календар →": "Open Calendar →",
  "Записатися на консультацію": "Book Consultation",
  "Консультація": "Consultation",

  // Months & Days
  "Січень": "January",
  "Лютий": "February",
  "Березень": "March",
  "Квітень": "April",
  "Травень": "May",
  "Червень": "June",
  "Липень": "July",
  "Серпень": "August",
  "Вересень": "September",
  "Жовтень": "October",
  "Листопад": "November",
  "Грудень": "December",
  "Понеділок": "Monday",
  "Вівторок": "Tuesday",
  "Середа": "Wednesday",
  "Четвер": "Thursday",
  "П’ятниця": "Friday",
  "Пн": "Mon",
  "Вт": "Tue",
  "Ср": "Wed",
  "Чт": "Thu",
  "Пт": "Fri",
  "Сб": "Sat",
  "Нд": "Sun",

  // Teacher Dashboard
  "Панель керування викладача": "Lecturer Control Dashboard",
  "Мій профіль і фото": "My Profile & Photo",
  "Аналітика групи з ШІ-тьютором": "AI Group Analytics",
  "ШІ-тьютор і методист": "AI Tutor & Methodologist",
  "Завантажити базу у Firebase": "Seed Database to Firebase",
  "Синхронізація…": "Syncing…",
  "Закріплені групи": "Assigned Groups",
  "Тем у поточному журналі": "Topics in Current Journal",
  "Очікують перевірки": "Pending Review",
  "Перейти до черги": "Go to Queue",
  "Розподіл оцінок ECTS": "ECTS Grade Distribution",
  "Оцінено студентів:": "Graded students:",
  "сер. бал": "avg score",
  "Динаміка за темами занять": "Topic Performance Trend",
  "Наведіть або оберіть точку для діапазону балів": "Hover or click a point for score range",
  "Порівняння груп": "Group Comparison",
  "Натисніть на групу для перемикання контексту": "Click a group to switch context",
  "Потребують додаткової уваги (< 70 б.)": "Needs Attention (< 70 pts)",
  "Усі оцінені студенти групи мають стабільно високі результати (≥ 70 балів).":
    "All graded students in this group show strong results (≥ 70 pts).",
  "ШІ-план": "AI Plan",
  "Журнал": "Journal",
  "Календар викладача: події, дедлайни та консультації": "Lecturer Calendar: Events, Deadlines & Office Hours",
  "Облік відвідуваності": "Attendance Tracking",
  "Клікабельна матриця відвідування пар (П / ПП / Н) з автоматичним підрахунком %.":
    "Interactive attendance matrix (P / E / A) with automatic % calculation.",
  "Відомість Н-5.01": "Form N-5.01 Report",
  "Автоматичне формування семестрової відомості успішності для друку та CSV.":
    "Automatic generation of semester grade reports for PDF print & CSV.",
  "Матеріали та SQL-тренажер": "Materials & SQL Trainer",
  "Керуйте лекціями, презентаціями, відео та інтерактивними завданнями з БД.":
    "Manage lectures, presentations, videos, and interactive database exercises.",

  // Attendance
  "Жива матриця відвідуваності": "Live Attendance Matrix",
  "Натисніть на клітинку, щоб змінити статус: П (Присутній) → ПП (Поважна причина) → Н (Відсутній)":
    "Click a cell to cycle status: П (Present) → ПП (Excused) → Н (Absent)",
  "Огляд відвідуваності занять по датах": "Attendance overview by class date",
  "Додати заняття": "Add Session",
  "Назва заняття": "Session Title",
  "Дата": "Date",
  "Створити колонку": "Create Column",
  "Середня відвідуваність групи": "Group Average Attendance",
  "Проведено занять у журналі": "Sessions Recorded",
  "Потребують уваги (<80%)": "Needs Attention (<80%)",
  "Відвідуваність": "Attendance",
  "Статус": "Status",
  "Усі «П»": "All Present",
  "У нормі": "Good Standing",
  "Потребує уваги": "Needs Attention",
  "ШІ-повідомлення": "AI Message",

  // Journal
  "Електронний журнал оцінок": "Electronic Gradebook Journal",
  "Додати тему / роботу": "Add Topic / Task",
  "Масове оцінювання": "Batch Grading",
  "Додати групу": "Add Group",
  "Додати студентів": "Add Students",
  "Новий журнал": "New Journal",
  "Шкала:": "Scale:",
  "100-бальна": "100-point",
  "5-бальна": "5-point",
  "Шкала ECTS": "ECTS Scale",
  "Усі типи": "All Types",
  "Лекції": "Lectures",
  "Лабораторні": "Labs",
  "Практичні": "Practices",
  "Контрольні": "Exams",
  "Усі студенти": "All Students",
  "Група ризику": "At Risk",
  "Є прогалини": "Has Gaps",
  "Лідери (90+)": "Leaders (90+)",
  "Сортування:": "Sort:",
  "За замовчуванням": "Default Order",
  "За алфавітом": "Alphabetical",
  "Середній ↓": "Average ↓",
  "Середній ↑": "Average ↑",
  "Аналітика": "Analytics",
  "Сховати аналітику": "Hide Analytics",
  "Показати аналітику": "Show Analytics",
  "Залікова": "Record #",
  "Сер. бал": "Avg Score",
  "Тренд": "Trend",
  "Дії": "Actions",
  "Оцінити": "Grade",
  "Порожніх клітинок": "Empty Cells",
  "Атестовано": "Attested",
  "Студентів у групі": "Students in Group",
  "Середній бал групи": "Group Average",

  // Homework Review
  "Перевірка робіт та код-рев’ю": "Assignment Grading & Code Review",
  "Мої здані роботи та рецензії": "My Submissions & Reviews",
  "Переглядайте код студентів зі Sandbox або GitHub і виставляйте бали напряму в журнал":
    "Review student code from Sandbox or GitHub and record grades straight into the gradebook",
  "Надсилайте репозиторії GitHub або код зі Sandbox та відстежуйте оцінки":
    "Submit GitHub repositories or Sandbox projects and track your grades",
  "Надіслати GitHub": "Submit GitHub Link",
  "У Sandbox": "Open Sandbox",
  "Очікують": "Pending",
  "Зараховані": "Approved",
  "Доопрацювання": "Needs Revision",
  "Тема / робота": "Topic / Assignment",
  "Формат": "Format",
  "Оцінка": "Score",
  "Дія": "Action",
  "Перевірити": "Review",
  "Переглянути": "Inspect",
  "Немає зданих робіт за вибраним фільтром. Надішліть код із розділу Code Sandbox.":
    "No submissions match this filter. Submit code from the Code Sandbox.",
  "ШІ-рубрика (4 критерії)": "AI 4-Criteria Rubric",
  "Чернетка ШІ-коментаря": "Draft AI Feedback",
  "Зарахувати та виставити в журнал": "Approve & Record Grade",
  "Повернути на доопрацювання": "Return for Revision",

  // Materials & SQL
  "Дисципліни та навчальні матеріали": "Courses & Learning Materials",
  "Додати матеріал": "Add Material",
  "SQL-тренажер": "SQL Trainer",
  "Глосарій термінів": "Glossary",
  "QR-коди доступу": "Access QR Codes",
  "Усі дисципліни": "All Courses",
  "Виконати SQL-запит": "Run SQL Query",
  "ШІ-підказка до запиту": "AI Query Hint",
  "Показати схему БД": "Show DB Schema",
  "Сховати схему БД": "Hide DB Schema",
  "Інтерактивний чек-лист засвоєння": "Interactive Mastery Checklist",
  "Медіатека: презентації та відеоуроки": "Media Library: Slides & Video Lessons",

  // Sandbox
  "Інтерактивний браузерний Code Sandbox": "Interactive Browser Code Sandbox",
  "HTML · CSS · Vanilla JS з миттєвим переглядом і консоллю":
    "HTML · CSS · Vanilla JS with live preview & console",
  "Виконати": "Run",
  "Автозапуск": "Auto-run",
  "Вкладки": "Tabs",
  "Разом": "Stacked",
  "Копіювати": "Copy",
  "Завантажити .html": "Download .html",
  "Згенерувати з ШІ": "Generate with AI",
  "ШІ-рев’ю коду": "AI Code Review",
  "Рубрика (100 б.)": "Rubric (100 pts)",
  "Надіслати викладачу": "Submit to Lecturer",
  "Запитати ШІ про код": "Ask AI About Code",
  "Живий результат": "Live Preview",
  "Консоль JS та REPL": "JS Console & REPL",
  "Очистити": "Clear",
  "Друкувати самооцінку": "Print Self-Check",

  // Tests & Flashcards
  "Банк тестів і конструктор завдань": "Quiz Bank & Assessment Studio",
  "Призначені та тренувальні тести": "Assigned & Practice Quizzes",
  "Створити тест": "Create Quiz",
  "ШІ-студія тестування": "AI Quiz Studio",
  "Самопідготовка з ШІ": "AI Practice Quiz",
  "Призначити групі": "Assign to Group",
  "Результати": "Results",
  "Пройти тест": "Start Quiz",
  "Миттєва перевірка та аналіз помилок": "Instant Grading & Error Analysis",
  "Експорт у флеш-картки": "Export to Flashcards",
  "Друкувати звіт (PDF)": "Print Report (PDF)",
  "Пояснити помилки з ШІ": "Explain Mistakes with AI",
  "Завершити тест": "Submit Quiz",
  "Наступне": "Next",
  "Попереднє": "Previous",
  "Режим кроків": "Step View",
  "Усі питання": "All Questions",
  "Тестування WEB": "Web Tech Testing",
  "Модуль тестування WEB та аналітика": "Web Design Testing & Analytics",
  "Конструктор і призначені тести": "Quiz Builder & Assignments",
  "Призначені тести та ШІ-самотест": "Assigned Quizzes & AI Practice",
  "Тренажер термінів і флеш-карток": "Terminology & Flashcards Trainer",
  "Інтерактивне інтервальне повторення": "Interactive Spaced Repetition",
  "Режим картки": "Card Mode",
  "Список колоди": "Deck List",
  "ШІ-генератор карток": "AI Flashcard Studio",
  "Додати картку": "Add Card",
  "Перемішати": "Shuffle",
  "Лише невивчені": "Unmastered Only",
  "Знаю / Засвоєно": "Mastered",
  "Позначити як вивчене": "Mark as Mastered",
  "Скинути прогрес": "Reset Progress",
  "Показати підказку": "Show Hint",
  "Перевернути картку": "Flip Card",

  // Student Grades & Study Plan
  "Електронна залікова книжка": "Digital Student Gradebook",
  "Середній бал": "Average Score",
  "ECTS · 5-бальна": "ECTS · 5-pt",
  "Атестація": "Attestation",
  "Потребує балів": "Needs Credits",
  "Друкувати виписку (PDF)": "Print Transcript (PDF)",
  "Розібрати слабкі теми з ШІ-тьютором": "Practice Weak Topics with AI Tutor",
  "Персональні ШІ-рекомендації за слабкими темами": "Personalized AI Study Recommendations",
  "Сформувати персональний ШІ-план": "Generate Personal AI Plan",
  "Оновити ШІ-план": "Refresh AI Plan",
  "Формуємо план…": "Generating plan…",
  "Головний фокус плану": "Primary Study Focus",
  "Орієнтир приросту": "Expected Gain",
  "Розібрати з ШІ-тьютором": "Study with AI Tutor",
  "Відкрити Code Sandbox": "Open Code Sandbox",
  "Пройти онлайн-тест": "Take Online Quiz",
  "Повторити флеш-картки": "Review Flashcards",
  "Переглянути матеріали": "Review Materials",
  "Високий пріоритет": "High Priority",
  "Середній пріоритет": "Medium Priority",
  "Для закріплення": "Reinforcement",
  "Академічний прогрес та XP": "Academic Progress & XP",
  "Симулятор «Що буде, якщо…»": "“What-If” Grade Simulator",
  "Прогноз рейтингу": "Score Forecast",
  "Очікуваний бал за наступну роботу": "Expected Score on Next Task",
  "Кількість майбутніх оцінок:": "Number of upcoming tasks:",
  "Прогнозований підсумок:": "Projected Final:",
  "Успішність за дисциплінами": "Performance by Course",
  "Розподіл балів по предметах": "Grade breakdown across courses",
  "Оцінки за темами та практичними": "Grades by Topic & Lab",
  "Виконати практичну у Sandbox →": "Complete Lab in Sandbox →",
  "Результати онлайн-тестів": "Online Quiz Results",
  "Надіслані роботи та рецензії": "Submitted Works & Reviews",

  // Timetable & Calendar
  "Розклад занять і календар дедлайнів": "Class Schedule & Deadlines",
  "Поточний тиждень занять у Кабінеті №58 та актуальні терміни здачі робіт.":
    "Current week classes in Lab #58 and active assignment deadlines.",
  "Додати пару": "Add Class",
  "Закрити форму": "Close Form",
  "Нова пара у розкладі": "New Class Session",
  "День тижня": "Day of Week",
  "№ пари": "Period #",
  "Час": "Time",
  "Група": "Group",
  "Дисципліна / тема": "Course / Topic",
  "Аудиторія": "Room",
  "Посилання на зустріч": "Meeting Link",
  "Зберегти пару": "Save Class",
  "Зараз триває": "In Progress",
  "Завершено": "Completed",
  "Наступна пара": "Upcoming",
  "Посилання на відеозустріч": "Join Video Meeting",
  "Найближчі дедлайни": "Upcoming Deadlines",
  "Активних дедлайнів не знайдено.": "No active deadlines found.",
  "Календар академічних подій, дедлайнів та консультацій":
    "Academic Calendar: Events, Deadlines & Consultations",
  "Єдиний графік лабораторних дедлайнів, онлайн-тестів, модульних контролів і консультацій у Кабінеті №58":
    "Unified schedule of lab deadlines, online quizzes, module exams, and office hours in Lab #58",
  "Експорт .ICS": "Export .ICS",
  "Додати подію": "Add Event",
  "Події обраного дня": "Selected Day Agenda",
  "Найближчі події та дедлайни": "Upcoming Events & Deadlines",
  "Дедлайн": "Deadline",
  "Онлайн-тест": "Online Quiz",
  "МКР / Залік": "Module Exam",
  "Подія коледжу": "College Event",

  // Capstone, Reports, Certificates, Plans, Parent, Profile
  "Вітрина курсових та дипломних проєктів": "Capstone & Course Projects Showcase",
  "Оцінювання за 4 критеріями (до 25 балів кожен): якість коду, архітектура, UI/UX та захист.":
    "4-criteria grading (up to 25 pts each): code quality, architecture, UI/UX & defense.",
  "Додати проєкт": "Add Project",
  "Зберегти проєкт": "Save Project",
  "Код (0–25)": "Code (0–25)",
  "Архітектура (0–25)": "Architecture (0–25)",
  "UI / Доступність (0–25)": "UI / A11y (0–25)",
  "Захист (0–25)": "Defense (0–25)",
  "Репозиторій GitHub": "GitHub Repository",
  "Живе демо": "Live Demo",
  "ШІ-питання до захисту": "AI Defense Questions",
  "Офіційна звітність та друковані PDF-форми": "Official Reporting & Printable PDF Forms",
  "Відомість успішності та виписки (PDF)": "Grade Reports & Academic Transcripts (PDF)",
  "Друкувати Н-5.01 (PDF)": "Print N-5.01 (PDF)",
  "Групова Н-5.01": "Group N-5.01",
  "Індивідуальна виписка": "Student Transcript",
  "Зведена семестрово-залікова відомість № Н-5.01": "Consolidated Semester Grade Report # N-5.01",
  "Індивідуальна виписка успішності студента": "Individual Student Academic Transcript",
  "Відмінно (5 / A)": "Excellent (5 / A)",
  "Добре (4 / B–C)": "Good (4 / B–C)",
  "Задовільно (3 / D–E)": "Satisfactory (3 / D–E)",
  "Неатестовано (FX)": "Fail / Unattested (FX)",
  "Прізвище, ім’я, по батькові": "Full Name",
  "№ залікової": "Record Book #",
  "Середній (100)": "Average (100)",
  "Національна шкала": "National Grade",
  "Генератор почесних грамот і сертифікатів": "Honors Certificates Generator",
  "Друкувати грамоту": "Print Certificate",
  "Дата вручення": "Award Date",
  "Формулювання нагородження": "Award Citation",
  "Грамота": "Certificate of Honor",
  "Нагороджується": "Awarded to",
  "Навчально-методичні комплекси та плани": "Academic Syllabi & Methodological Kits",
  "Робочі програми дисциплін, силабуси, методичні вказівки, паспорти кабінетів і прикріплені файли матеріалів.":
    "Course curricula, syllabi, lab guides, lab passports, and attached learning materials.",
  "Додати документ і вкладення": "Add Document & Files",
  "Документів у базі": "Total Documents",
  "Прикріплених файлів і посилань": "Attached Files & Links",
  "Дисциплін охоплено": "Courses Covered",
  "Навантаження у планах": "Planned Workload",
  "Спочатку закріплені": "Pinned First",
  "За кількістю вкладень": "By Attachment Count",
  "Батьківський кабінет · Контроль успішності": "Parent Portal · Academic Progress",
  "Поради ШІ-тьютора для батьків": "AI Tutor Advice for Parents",
  "Поточний рейтинг": "Current Rating",
  "Відвідуваність занять": "Class Attendance",
  "Статус атестації": "Attestation Status",
  "Атестовано успішно": "Attested Successfully",
  "Успішність дитини за дисциплінами": "Student Performance by Course",
  "Актуальні бали за програмою": "Current curriculum scores",
  "Останні оцінки у журналі": "Recent Gradebook Marks",
  "Онлайн-тести та здані практичні роботи": "Online Quizzes & Practical Submissions",
  "Повідомлення та зворотний зв’язок із викладачем": "Messages & Feedback with Lecturer",
  "Викладачі кафедри та циклової комісії": "Department Faculty Directory",
  "Мій профіль викладача": "My Lecturer Profile",
  "Редагувати свій профіль і фото": "Edit My Profile & Photo",
  "Редагувати свій профіль": "Edit My Profile",
  "Змінити фото": "Change Photo",
  "Зберегти профіль": "Save Profile",
  "Завантажити фото": "Upload Photo",
  "Вказати URL фото": "Enter Photo URL",
  "Прибрати фото": "Remove Photo",
  "Освіта та кваліфікація": "Education & Qualifications",
  "Дисципліни, що викладаються": "Courses Taught",
  "Навчальні програми": "Course Syllabi",
  "Ваш профіль": "Your Profile",
  "Викладач вищої категорії": "Senior Lecturer (Highest Category)",
  "Викладач фахових дисциплін": "Lecturer in Specialized Computing Courses",
  "Циклова комісія комп’ютерних дисциплін": "Cycle Commission of Computer Disciplines",
  "Перейти до свого профілю та фото": "Go to my profile & photo",
  "Активна група на панелі": "Active dashboard group",
  "Немає даних за темами.": "No topic data yet.",
  "Змінити власне фото або інформацію": "Change your photo or info",
  "Фото викладача": "Lecturer Photo",
  "Обробка…": "Processing…",
  "Збереження…": "Saving…",
  "Додати дисципліну…": "Add course…",
  "Помилка обробки фото": "Photo processing error",
  "Максимум 15 дисциплін у профілі": "Maximum 15 courses in profile",
  "Вкажіть ПІБ викладача": "Enter lecturer full name",
  "Вкажіть контактну електронну пошту": "Enter contact email address",
  "Додайте хоча б одну дисципліну": "Add at least one course",

  // Journal Extra
  "ПІБ або залікова…": "Name or record #…",
  "Предмет": "Course",
  "Журнал експортовано у CSV": "Gradebook exported to CSV",
  "< 60 б. або ≥ 2 пропуски": "< 60 pts or ≥ 2 absences",
  "Є пропуски / борги": "Has gaps / missing marks",
  "Відмінники (90+)": "Top Scorers (90+)",
  "немає балів": "no scores",
  "Перейти до першої порожньої клітинки": "Jump to first empty cell",
  "Фільтр колонок журналу": "Journal column filter",
  "Сортування списку студентів": "Sort student list",
  "Вилучити тему": "Remove topic",
  "Оцінка (2–5) або Н/Б:": "Grade (2–5) or N/A:",
  "Бал (0–100) або Н/Б:": "Score (0–100) or N/A:",
  "Зберегти і перейти до наступного студента в списку": "Save and jump to next student",
  "Напр.: Лабораторна 2. CSS Grid": "e.g., Lab 2. CSS Grid",
  "Некоректний бал": "Invalid score",
  "Оцінка (2–5)": "Grade (2–5)",
  "Бал (0–100)": "Score (0–100)",
  "Напр.: К-32": "e.g., K-32",
  "Інженерія ПЗ · 3 курс": "Software Engineering · Year 3",
  "Напр.: Організація баз даних та знань": "e.g., Database & Knowledge Organization",
  "Немає журналів": "No journals",
  "Нова тема": "New Topic",
  "Масова оцінка": "Batch Grade",
  "Нова група": "New Group",
  "Лівий стовпчик: середній бал теми · Правий: % оцінених робіт": "Left bar: topic average · Right bar: % graded",
  "Згенерувати ШІ-план роботи з групою ризику": "Generate AI remediation plan for at-risk group",
  "Усі типи колонок": "All Column Types",
  "За списком": "By List Order",
  "За прізвищем (А–Я)": "By Name (A–Z)",

  // Materials Extra
  "Презентація": "Presentation",
  "Відео": "Video",
  "Помилка виконання SQL": "SQL execution error",
  "Довільний запит": "Custom Query",
  "Помилка ШІ-підказки": "AI hint error",
  "Не вдалося отримати підказку.": "Could not get AI hint.",
  "Вкажіть коректну адресу (https://…)": "Enter a valid URL (https://…)",
  "QR-коди дисциплін згенеровано": "Course QR codes generated",
  "Помилка генерації QR-кодів": "QR code generation error",
  "Додайте файл або посилання з https://": "Attach a file or https:// link",
  "Файл перевищує 10 МБ. Завантажте на Google Диск і вставте посилання.":
    "File exceeds 10 MB. Upload to Google Drive and paste the link.",
  "Медіа-матеріал додано": "Media material added",
  "Матеріал вилучено": "Material removed",
  "SQL-тренажер →": "SQL Trainer →",
  "Матеріали курсу →": "Course Materials →",
  "Сховати дані таблиць": "Hide Table Data",
  "Переглянути таблиці БД": "View DB Tables",
  "Аналізую…": "Analyzing…",
  "Запит до БД": "Database Query",
  "Результат SQL збережено у CSV": "SQL result exported to CSV",
  "Пошук терміна або визначення…": "Search term or definition…",
  "БД та знання": "DB & Knowledge",
  "Назва презентації або відео": "Presentation or video title",
  "Посилання (YouTube / Google Slides)": "Link (YouTube / Google Slides)",
  "Файл (PDF/DOCX/PPTX до 10 МБ)": "File (PDF/DOCX/PPTX up to 10 MB)",
  "Відкрити ресурс": "Open Resource",
  "Пошук теми, лекції або лабораторної…": "Search topic, lecture, or lab…",
  "Фільтр за дисципліною": "Filter by course",
  "Усі матеріали": "All Materials",
  "МКР / Заліки": "Exams / Tests",
  "Лекція": "Lecture",
  "Лабораторна": "Lab",
  "Вилучити матеріал": "Remove material",
  "Навчально-методичні матеріали до заняття.": "Methodological & learning materials for the lesson.",
  "Напр.: Лекція 4. Асинхронний JavaScript": "e.g., Lecture 4. Asynchronous JavaScript",
  "Найближчі дедлайни, тести та консультації": "Upcoming deadlines, quizzes, and office hours",
  "Практична:": "Practical:",
  "Самостійна:": "Self-study:",

  // Plans & Attachments
  "Додати документ": "Add Document",
  "Пошук документа за назвою чи описом…": "Search document by title or summary…",
  "Спеціальність 121 ПЗ": "Specialty 121 Software Engineering",
  "Не вдалося відобразити текстовий вміст файлу.": "Unable to preview text content of this file.",
  "Помилка збереження файлу": "File save error",
  "Без файлів": "No files",
  "Затверджений документ освітнього процесу.": "Approved academic curriculum document.",
  "Документ і вкладення оновлено": "Document & attachments updated",
  "Документ із вкладеннями додано": "Document with attachments added",
  "Посилання на матеріал додано": "Material link added",
  "Вкладення видалено": "Attachment removed",
  "Документ видалено": "Document deleted",
  "Файл не знайдено у локальному сховищі браузера": "File not found in local browser storage",
  "Сортування документів": "Sort documents",
  "Редагування документа та вкладень": "Edit Document & Attachments",
  "Новий навчально-методичний документ": "New Academic Document",
  "Наприклад: Силабус курсу «WEB-технології»": "e.g., Course Syllabus “Web Technologies”",
  "Робоча програма, Силабус…": "Curriculum, Syllabus…",
  "Короткий опис змісту, тем, практичних або критеріїв оцінювання…":
    "Brief summary of topics, labs, or grading rubric…",
  "Завантаження файлів…": "Uploading files…",
  "Перетягніть файли сюди або натисніть для вибору": "Drag files here or click to browse",
  "Назва посилання (необов’язково)": "Link label (optional)",
  "https://drive.google.com/… або посилання на матеріал": "https://drive.google.com/… or material URL",
  "Оновити документ": "Update Document",
  "Зберегти документ": "Save Document",
  "Відкріпити": "Unpin",
  "Закріпити вгорі": "Pin to top",
  "Редагувати документ": "Edit document",
  "Видалити документ": "Delete document",
  "Назва матеріалу…": "Material title…",
  "Поки немає прикріплених файлів. Натисніть «+ Файл» або «Посилання», щоб додати матеріали.":
    "No files attached yet. Click “+ File” or “Link” to add learning materials.",
  "Викладач ще не прикріпив файлів до цього документа.": "No files attached to this document yet.",
  "Переглянути в порталі": "Preview in Portal",
  "Завантажити файл": "Download File",
  "Видалити вкладення": "Remove attachment",
  "Закрити перегляд": "Close Preview",
  "Додати посилання": "Add Link",
  "Файл": "File",
  "+ Файл": "+ File",
  "Скачати": "Download",
  "У новій вкладці": "New Tab",

  // Homework & Student Grades
  "Введіть коректний бал від 0 до 100": "Enter a valid score from 0 to 100",
  "Помилка ШІ-аналізу": "AI analysis error",
  "Чернетку рецензії згенеровано": "Draft review generated",
  "Помилка ШІ-запиту": "AI request error",
  "не вказано": "not specified",
  "Помилка ШІ-оцінювання за рубрикою": "AI rubric grading error",
  "Не вдалося сформувати рубрику": "Failed to generate rubric",
  "Увійдіть у кабінет студента, щоб надіслати роботу": "Sign in as a student to submit work",
  "Вкажіть коректне посилання з https://": "Enter a valid https:// URL",
  "Практична робота": "Practical Assignment",
  "Деталі": "Details",
  "Перегляд роботи студента": "Student Submission Review",
  "Формую рубрику…": "Building rubric…",
  "Оцінити за рубрикою (ШІ)": "Grade with AI Rubric",
  "Аналізую код…": "Analyzing code…",
  "ШІ-підказка рецензії": "AI Review Draft",
  "Сильні сторони коду та що варто покращити…": "Code strengths and areas for improvement…",
  "Потрібне доопрацювання": "Needs Revision",
  "Робота в черзі на перевірку. Після рецензування тут з’явиться коментар викладача та оцінка в журналі.":
    "Submission queued for review. Lecturer feedback and gradebook score will appear here once graded.",
  "Коментар викладача не додано.": "No lecturer comment added.",
  "Напр.: Лабораторна 1. Адаптивна сітка": "e.g., Lab 1. Responsive Grid",
  "На доопрацюванні": "Needs Revision",
  "Зовнішній репозиторій / посилання:": "External repository / link:",
  "Зарахувати та записати в журнал": "Approve & Record in Gradebook",
  "Н/Б": "N/A",
  "немає оцінки": "not graded",
  "Не вдалося сформувати персональний ШІ-план.": "Failed to generate personal AI study plan.",
  "Персональний ШІ-план оновлено": "Personal AI study plan updated",
  "Не вдалося отримати ШІ-рекомендації.": "Failed to load AI recommendations.",
  "Отримано (бал ≥ 85)": "Earned (score ≥ 85)",
  "Дані студента не знайдено.": "Student record not found.",
  "Тема / Робота": "Topic / Assignment",
  "Оцінка (100 / 5)": "Score (100 / 5)",
  "Ви ще не проходили призначені тести в цій сесії.": "You have not completed assigned quizzes yet.",
  "Національна · ECTS": "National · ECTS",
  "Складені онлайн-тести": "Completed Online Quizzes",

  // Tests & Flashcards
  "базовий": "basic",
  "середній": "intermediate",
  "профільний": "advanced",
  "Усі ці питання вже є у вашій колоді флеш-карток": "All of these questions are already in your flashcards deck",
  "не обрано": "not selected",
  "Помилка ШІ-пояснення": "AI explanation error",
  "Не вдалося отримати пояснення ШІ": "Could not load AI explanation",
  "Вкажіть назву тесту": "Enter quiz title",
  "Зміни у тесті збережено": "Quiz changes saved",
  "Помилка ШІ-генерації": "AI generation error",
  "Не вдалося згенерувати тест": "Could not generate quiz",
  "Пошук за назвою тесту, дисципліною або питанням…": "Search by quiz title, course, or question…",
  "Переглянути питання": "View Questions",
  "Редагувати тест": "Edit Quiz",
  "Експортувати запитання у флеш-картки": "Export Questions to Flashcards",
  "Видалити тест": "Delete Quiz",
  "Конструктор нового тесту": "New Quiz Builder",
  "Напр.: Тест 3. Семантика HTML5": "e.g., Quiz 3. HTML5 Semantics",
  "Складність тесту": "Quiz Difficulty",
  "Кількість запитань для ШІ": "Question Count for AI",
  "Або власна тема (напр.: SQL JOIN, CSS Grid)…": "Or custom topic (e.g., SQL JOIN, CSS Grid)…",
  "Опціонально: вставте фрагмент конспекту, лекції чи коду — ШІ складе запитання саме за цим матеріалом…":
    "Optional: paste lecture notes or code — AI will build questions directly from your material…",
  "Генерую питання…": "Generating questions…",
  "Згенерувати питання з ШІ": "Generate Questions with AI",
  "Текст запитання": "Question text",
  "Методичне пояснення правильної відповіді (опціонально)": "Explanation for the correct answer (optional)",
  "Оновити тест": "Update Quiz",
  "Зберегти тест": "Save Quiz",
  "Н/А": "N/A",
  "Не складено": "Not completed",
  "Закрити панель тренування": "Close Practice Panel",
  "Або своя тема (напр.: CSS Flexbox, JOIN)…": "Or custom topic (e.g., CSS Flexbox, JOIN)…",
  "Кількість запитань": "Questions",
  "Готую…": "Preparing…",
  "Почати тест": "Start Quiz",
  "Знайти тест за назвою або дисципліною…": "Find quiz by title or course…",
  "Пройти повторно": "Retake Quiz",
  "Розпочати тестування": "Start Quiz",
  "Скасувати тест": "Cancel Quiz",
  "Загальне": "General",
  "Картки перемішано": "Flashcards shuffled",
  "Картку видалено з колоди": "Card removed from deck",
  "Нову флеш-картку додано": "New flashcard added",
  "Оберіть тему або введіть запит для ШІ": "Select a topic or enter a prompt for AI",
  "Прогрес вивчення карток скинуто": "Flashcard mastery progress reset",
  "Закрити генератор": "Close Generator",
  "БД": "DB",
  "Напр.: Нормалізація БД (1НФ–3НФ), CSS Grid…": "e.g., DB Normalization (1NF–3NF), CSS Grid…",
  "Кількість карток": "Card Count",
  "Опціонально: вставте тези лекції або фрагмент коду, з якого потрібно створити картки…":
    "Optional: paste lecture notes or code snippets to turn into flashcards…",
  "Генерую картки…": "Generating cards…",
  "Питання або термін": "Question or term",
  "Правильна відповідь або визначення": "Correct answer or definition",
  "Приклад коду або підказка (опціонально)": "Code example or hint (optional)",
  "Пошук терміна, визначення або прикладу…": "Search term, definition, or example…",
  "Скинути статус засвоєних карток": "Reset mastered cards status",
  "Усі картки в цій категорії вже засвоєно. Вимкніть фільтр «Лише невивчені», щоб повторити матеріал.":
    "All cards in this category are mastered. Turn off “Unmastered Only” to review them.",
  "Карток за заданим запитом не знайдено.": "No flashcards match your search.",
  "Перевернути флеш-картку": "Flip flashcard",
  "Позначено як засвоєне": "Marked as mastered",
  "Потребує повторення": "Needs review",
  "Засвоєно": "Mastered",
  "Позначити як засвоєну": "Mark as Mastered",
  "На повторенні": "Needs Review",
  "Засвоїти": "Master",
  "Видалити картку": "Delete card",
  "Картка 3D": "3D Card",
  "ШІ-колода з теми": "AI Topic Deck",
  "Усього в колоді": "Total in Deck",
  "Залишилось повторити": "Remaining to Review",
  "ШІ-генератор флеш-карток із тем курсу та конспектів": "AI Flashcards Generator from Course Topics & Notes",
  "Обрати тему з плану…": "Choose course topic…",
  "5 карток": "5 cards",
  "8 карток": "8 cards",
  "12 карток": "12 cards",

  // Sandbox, Reports, Calendar, AI Assistant
  "+ Секція": "+ Section",
  "+ Форма": "+ Form",
  "+ Flex-ряд": "+ Flex Row",
  "+ Grid-сітка": "+ Grid Layout",
  "+ Обробник кліку": "+ Click Handler",
  "Клік опрацьовано успішно": "Click handled successfully",
  "Помилка виконання": "Runtime error",
  "Повний HTML-код скопійовано в буфер": "Full HTML copied to clipboard",
  "Не вдалося скопіювати код": "Failed to copy code",
  "Файл .html завантажено": ".html file downloaded",
  "Помилка запиту до ШІ": "AI request error",
  "Помилка ШІ-самоперевірки за рубрикою": "AI rubric self-check error",
  "Не вдалося виконати самоперевірку": "Could not complete self-check",
  "Опишіть, який макет чи компонент потрібно створити": "Describe the layout or component to create",
  "Помилка ШІ-генерації коду": "AI code generation error",
  "Некоректна відповідь від ШІ": "Invalid AI response",
  "Стартовий проєкт згенеровано у Sandbox": "Starter project generated in Sandbox",
  "Не вдалося згенерувати код": "Failed to generate code",
  "Увійдіть у кабінет, щоб надіслати роботу": "Sign in to submit your work",
  "Порожній проєкт": "Empty Project",
  "Перевіряю…": "Checking…",
  "Самоперевірка (100 б.)": "Self-Check (100 pts)",
  "ШІ-розбір коду": "AI Code Review",
  "Напр.: адаптивна картка товару з лічильником кількості та кошиком":
    "e.g., responsive product card with quantity counter and cart",
  "Генерую код…": "Generating code…",
  "Згенерувати код": "Generate Code",
  "Адаптивна картка студента з перемикачем теми": "Responsive student card with theme toggle",
  "Інтерактивний таймер Помодоро з прогрес-баром": "Interactive Pomodoro timer with progress bar",
  "Таблиця рейтингу з живим пошуком на JS": "Leaderboard table with live JS search",
  "Помилка": "Error",
  "Телефон": "Phone",
  "Планшет": "Tablet",
  "Зменшити прев’ю": "Collapse Preview",
  "Відомість експортовано у CSV (Excel)": "Grade sheet exported to CSV (Excel)",
  "Відмінно (5)": "Excellent (5)",
  "Добре (4)": "Good (4)",
  "Задовільно (3)": "Satisfactory (3)",
  "Незадовільно (2)": "Fail (2)",
  "Підсумковий бал (100)": "Final Score (100)",
  "Тема / Завдання": "Topic / Assignment",
  "У групі немає студентів.": "No students in this group.",
  "Тестування": "Assessment",
  "Календар експортовано у формат .ICS": "Calendar exported to .ICS",
  "Попередній місяць": "Previous month",
  "Наступний місяць": "Next month",
  "Видалити подію": "Delete event",
  "Напр.: Захист лабораторної №2": "e.g., Lab #2 Defense",
  "Каб. 58 / Google Meet": "Lab #58 / Google Meet",
  "Короткі вказівки для студентів…": "Brief instructions for students…",
  "Календар подій, дедлайнів та консультацій": "Events, Deadlines & Consultations Calendar",
  "Немає подій": "No events",
  "Найближчих подій за вибраним фільтром немає.": "No upcoming events match this filter.",
  "Згенерувати тест із JSON": "Generate Quiz from JSON",
  "Набір флеш-карток": "Flashcards Set",
  "Рубрика оцінювання ЛР": "Lab Grading Rubric",
  "Огляд прогресу та ризиків": "Progress & Risk Review",
  "Проаналізуй поточні результати студента та підкажи, на які теми варто звернути увагу перед заліком.":
    "Analyze the student's current scores and suggest topics to focus on before the final exam.",
  "План підготовки на тиждень": "Weekly Study Plan",
  "Склади комфортний тижневий режим підготовки до найближчих дедлайнів без перевантаження.":
    "Create a balanced weekly study plan for upcoming deadlines without burnout.",
  "Розібрати складну тему покроково": "Step-by-Step Topic Breakdown",
  "Тренування перед тестом": "Pre-Quiz Practice",
  "Допомога з кодом / SQL": "Code / SQL Help",
  "Зроби завдання складнішими": "Make Tasks Harder",
  "Перетвори у JSON для тесту": "Convert to Quiz JSON",
  "Склади план консультації": "Draft Consultation Plan",
  "Як організувати підготовку?": "How should I organize study time?",
  "Про що спитати викладача?": "What should I ask the lecturer?",
  "Поясни простіше": "Explain Simpler",
  "Наведи приклад коду": "Show Code Example",
  "Задай наступне питання": "Ask Follow-Up Question",
  "Не вдалося обробити зображення": "Could not process image",
  "Тест від ШІ-тьютора": "AI Tutor Quiz",
  "Навчальна консультація": "Study Consultation",
  "Конспект від ШІ-тьютора": "AI Tutor Summary",
  "Щойно": "Just now",
  "Збережено в сповіщеннях": "Saved to notifications",
  "Активна дисципліна": "Active Course",
  "Режим ШІ-тьютора": "AI Tutor Mode",
  "Видалити діалог": "Delete conversation",
  "Тон тьютора": "Tutor Tone",
  "Доданий скріншот": "Attached screenshot",
  "Текст скопійовано": "Text copied",
  "Прев’ю скріншоту": "Screenshot preview",
  "Скріншот помилки": "Error screenshot",
  "Прибрати зображення": "Remove image",
  "Додати скріншот помилки або фото завдання": "Attach error screenshot or assignment photo",
  "Додати зображення": "Add Image",

  // Toasts & PortalContext
  "Новий діалог із ШІ-тьютором": "New AI Tutor Chat",
  "Користувач ЛНУП": "LNUP User",
  "Помилка авторизації Google": "Google Sign-In Error",
  "Для синхронізації увійдіть через Google": "Sign in with Google to sync",
  "Хмарні дані синхронізовано з Firebase": "Cloud data synced with Firebase",
  "Спочатку увійдіть через Google-акаунт викладача": "Sign in with a lecturer Google account first",
  "Помилка завантаження в хмару": "Cloud upload error",
  "Профіль оновлено": "Profile updated",
  "Ви перейшли в гостьовий режим": "Switched to Guest mode",
  "Реєстрацію завершено!": "Registration complete!",
  "Оцінку збережено в журналі": "Grade saved in journal",
  "Масове оцінювання застосовано!": "Batch grading applied!",
  "Матеріал / тему додано": "Material / topic added",
  "Тему вилучено": "Topic removed",
  "Група з таким кодом уже існує": "A group with this code already exists",
  "Нових студентів не додано": "No new students added",
  "Такий журнал для цієї групи вже існує": "This journal already exists for this group",
  "Додано нове заняття до матриці відвідуваності": "New session added to attendance matrix",
  "Роботу перевірено та зараховано": "Submission reviewed and approved",
  "Роботу повернуто на доопрацювання": "Submission returned for revision",
  "Рецензію збережено, оцінку синхронізовано з журналом": "Review saved & grade synced with journal",
  "Практична робота зі Sandbox": "Sandbox Practical Assignment",
  "Нова робота зі Sandbox": "New Sandbox Submission",
  "Роботу зі Sandbox надіслано викладачу!": "Sandbox work submitted to lecturer!",
  "Практична робота (GitHub)": "Practical Assignment (GitHub)",
  "Надіслано практичну роботу": "Practical assignment submitted",
  "Посилання на роботу надіслано викладачу!": "Submission link sent to lecturer!",
  "Призначено новий тест": "New quiz assigned",
  "Тест видалено": "Quiz deleted",
  "Тест завершено": "Quiz completed",
  "Нова подія в календарі": "New calendar event",
  "Подію додано в академічний календар": "Event added to academic calendar",
  "Подію видалено з календаря": "Event removed from calendar",
  "Індивідуальна консультація": "1-on-1 Consultation",
  "Опитування лекцій (ШІ)": "AI Lecture Polls",
  "ШІ-опитування лекцій": "AI Lecture Polls",
  "ШІ-опитування": "AI Polls",
  "ШІ-опитування та рефлексії за лекціями": "AI Lecture Polls & Reflections",
};

const PATTERN_RULES: Array<[RegExp, (...m: string[]) => string]> = [
  [/^Група\s+(.+)$/i, (_all, g) => `Group ${localizeGroupLabel(g, "en")}`],
  [/^Профілі викладачів\s*\((\d+)\)$/i, (_all, n) => `Lecturer Profiles (${n})`],
  [/^Усі\s*\((\d+)\)$/i, (_all, n) => `All (${n})`],
  [/^Усі типи\s*\((\d+)\)$/i, (_all, n) => `All Types (${n})`],
  [/^Сповіщення\s*\((\d+)\)$/i, (_all, n) => `Notifications (${n})`],
  [/^(\d+)\s+пара$/i, (_all, n) => `Period ${n}`],
  [/^(\d+)\s+тем$/i, (_all, n) => `${n} topics`],
  [/^(\d+)\s+студ\.?$/i, (_all, n) => `${n} students`],
  [/^(\d+)\s+карток$/i, (_all, n) => `${n} cards`],
  [/^(\d+)\s+питань$/i, (_all, n) => `${n} questions`],
  [/^(\d+)\s+год\.?$/i, (_all, n) => `${n} hrs`],
  [/^(\d+)\s+семестр$/i, (_all, n) => `Semester ${n}`],
  [/^Оцінено робіт:\s*(\d+)\s*з\s*(\d+)$/i, (_all, a, b) => `Graded: ${a} of ${b}`],
  [/^Відвідано\s+(\d+)\s+з\s+(\d+)\s+занять$/i, (_all, a, b) => `Attended ${a} of ${b} classes`],
  [/^Оцінено тем у журналі:\s*(\d+)$/i, (_all, n) => `Topics graded: ${n}`],
  [/^До\s+(\d{4}-\d{2}-\d{2})$/i, (_all, d) => `Due ${d}`],
  [/^Рівень\s+(\d+)\s*·\s*(\d+)\s*XP$/i, (_all, lvl, xp) => `Level ${lvl} · ${xp} XP`],
  [/^Прогрес до рівня\s+(\d+)$/i, (_all, lvl) => `Progress to Level ${lvl}`],
  [/^Показано:\s*(\d+)$/i, (_all, n) => `Shown: ${n}`],
  [/^Знайдено:\s*(\d+)$/i, (_all, n) => `Found: ${n}`],
  [/^Лідери рейтингу\s*\((.+)\)$/i, (_all, g) => `Top Performers (${localizeGroupLabel(g, "en")})`],
  [/^Викладач:\s*(.+)$/i, (_all, name) => `Lecturer: ${name}`],
  [/^Робоча програма дисципліни\s*«(.+)»$/i, (_all, subj) => `Course Curriculum “${localizeDiscipline(subj, "en")}”`],
  [/^Паспорт кабінету №58\s*\((.+)\)$/i, (_all, sub) => `Lab #58 Passport (${localizeDiscipline(sub, "en")})`],
  [/^Робоча програма$/i, () => "Course Curriculum"],
  [/^Силабус$/i, () => "Syllabus"],
  [/^Методичні вказівки$/i, () => "Lab Guidelines"],
  [/^Лабораторний практикум$/i, () => "Lab Practicum"],
  [/^Критерії оцінювання$/i, () => "Grading Rubric"],
  [/^Паспорт кабінету$/i, () => "Lab Passport"],
  [/^Комплект матеріалів$/i, () => "Materials Kit"],
  [/^Відмінно\s*\(5\)$/i, () => "Excellent (5)"],
  [/^Добре\s*\(4\)$/i, () => "Good (4)"],
  [/^Задовільно\s*\(3\)$/i, () => "Satisfactory (3)"],
  [/^Незадовільно\s*\(2\)$/i, () => "Fail (2)"],
  [/^Очікує перевірки$/i, () => "Pending Review"],
  [/^На доопрацювання$/i, () => "Needs Revision"],
  [/^Зараховано\s*·\s*(.+)$/i, (_all, sc) => `Approved · ${sc.replace(/б\.?/, "pts")}`],
  [/^Посилання$/i, () => "Link"],
  [/^(\d+)\s+вкл\.?$/i, (_all, n) => `${n} files`],
  [/^Вкладення матеріалів\s*\((\d+)\)$/i, (_all, n) => `Material Attachments (${n})`],
  [/^Залікова книжка\s*(.+)$/i, (_all, b) => `Record Book ${b}`],
  [/^Рівень ECTS:\s*(.+)$/i, (_all, v) => `ECTS Grade: ${v}`],
];

// Word-level safe fallback replacements for long composite Ukrainian sentences
const PHRASE_FRAGMENTS: Array<[RegExp, string]> = [
  [/WEB-технології та WEB-дизайн/g, "Web Technologies & Web Design"],
  [/Вебтехнології та вебдизайн/g, "Web Technologies & Web Design"],
  [/Організація баз даних та знань/g, "Database & Knowledge Organization"],
  [/Інформатика/g, "Computer Science"],
  [/ВСП «Стрийський фаховий коледж ЛНУП»/g, "Stryi Vocational College of LNUP"],
  [/Цифровий освітній простір/g, "Digital Academic Space"],
  [/Кабінет №58/g, "Lab #58"],
  [/Каб\.\s*58/g, "Lab #58"],
  [/Відповідальний викладач:/g, "Lead Lecturer:"],
  [/Консультаційні години/g, "Office Hours"],
  [/Підсумковий рейтинг:/g, "Final Score:"],
  [/Рівень ECTS:/g, "ECTS Grade:"],
  [/Дата формування:/g, "Generated on:"],
  [/Підпис викладача:/g, "Lecturer signature:"],
  [/Сформовано:/g, "Generated:"],
  [/Дисципліна:/g, "Course:"],
  [/Студент:/g, "Student:"],
  [/Група:/g, "Group:"],
  [/Залікова:/g, "Record Book:"],
  [/Середній бал групи:/g, "Group Average:"],
  [/Якість знань:/g, "Quality Rate:"],
  [/Робоча програма дисципліни/g, "Course Curriculum"],
  [/Паспорт кабінету №58/g, "Lab #58 Passport"],
  [/Спеціальність 121 ПЗ/g, "Specialty 121 Software Engineering"],
  [/Спеціальність/g, "Specialty"],
  [/Пошук за назвою або описом…/g, "Search by title or description…"],
  [/Пошук за назвою документа, описом або назвою прикріпленого файлу…/g, "Search by document title, summary, or attachment…"],
  [/Пошук розділів, студентів, тем, термінів або дій…/g, "Search sections, students, topics, glossary, or actions…"],
  [/Пошук події чи теми…/g, "Search event or topic…"],
  [/Запитайте або вставте \(Ctrl\+V\) скріншот помилки…/g, "Ask a question or paste (Ctrl+V) a screenshot…"],
  [/Напишіть запитання викладачу щодо навчання…/g, "Write a message to the lecturer about studies…"],
  [/Оцінено робіт:/g, "Graded works:"],
  [/Очікує перевірки/g, "Pending Review"],
  [/На доопрацювання/g, "Needs Revision"],
  [/Коментар викладача:/g, "Lecturer Feedback:"],
  [/Рецензія викладача:/g, "Lecturer Review:"],
];

export function translateStringToEn(raw: string): string {
  if (!raw || !/[А-Яа-яІіЇїЄєҐґ]/.test(raw)) return raw;

  const leading = raw.match(/^\s*/)?.[0] ?? "";
  const trailing = raw.match(/\s*$/)?.[0] ?? "";
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  if (EXACT_UA_TO_EN[trimmed]) {
    return `${leading}${EXACT_UA_TO_EN[trimmed]}${trailing}`;
  }
  if (DISCIPLINE_EN[trimmed]) {
    return `${leading}${DISCIPLINE_EN[trimmed]}${trailing}`;
  }

  for (const [regex, replacer] of PATTERN_RULES) {
    const m = trimmed.match(regex);
    if (m) {
      return `${leading}${replacer(...m)}${trailing}`;
    }
  }

  let out = trimmed;
  for (const [regex, rep] of PHRASE_FRAGMENTS) {
    out = out.replace(regex, rep);
  }
  return `${leading}${out}${trailing}`;
}

const SKIP_TEXT_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "SVG", "TEXTAREA"]);
const SKIP_ATTR_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "SVG"]);
const ATTRS_TO_TRANSLATE = ["placeholder", "title", "aria-label"] as const;

export function useSiteAutoTranslate(lang: PortalLang, activeTab: TabId) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.getElementById("root");
    if (!root) return;

    const textOrig = new WeakMap<Text, string>();
    const attrOrig = new WeakMap<Element, Partial<Record<(typeof ATTRS_TO_TRANSLATE)[number], string>>>();
    let isMutating = false;
    let rafId = 0;

    const shouldSkipText = (el: Element | null): boolean => {
      if (!el) return true;
      if (SKIP_TEXT_TAGS.has(el.tagName)) return true;
      if (el.closest("[data-no-i18n='true']")) return true;
      return false;
    };

    const shouldSkipAttr = (el: Element | null): boolean => {
      if (!el) return true;
      if (SKIP_ATTR_TAGS.has(el.tagName)) return true;
      if (el.closest("[data-no-i18n='true']")) return true;
      return false;
    };

    const processTextNode = (node: Text, targetLang: PortalLang) => {
      const parentEl = node.parentElement;
      if (shouldSkipText(parentEl)) return;
      const current = node.nodeValue ?? "";

      if (targetLang === "en") {
        // If current value still contains Cyrillic, save as original Ukrainian source
        if (/[А-Яа-яІіЇїЄєҐґ]/.test(current)) {
          textOrig.set(node, current);
          const translated = translateStringToEn(current);
          if (translated !== current) {
            node.nodeValue = translated;
          }
        }
      } else {
        const orig = textOrig.get(node);
        if (orig !== undefined && orig !== current) {
          node.nodeValue = orig;
        }
      }
    };

    const processElementAttrs = (el: Element, targetLang: PortalLang) => {
      if (shouldSkipAttr(el)) return;
      let stored = attrOrig.get(el);
      for (const attr of ATTRS_TO_TRANSLATE) {
        const val = el.getAttribute(attr);
        if (val === null) continue;
        if (targetLang === "en") {
          if (/[А-Яа-яІіЇїЄєҐґ]/.test(val)) {
            if (!stored) {
              stored = {};
              attrOrig.set(el, stored);
            }
            stored[attr] = val;
            const translated = translateStringToEn(val);
            if (translated !== val) {
              el.setAttribute(attr, translated);
            }
          }
        } else if (stored?.[attr] !== undefined && stored[attr] !== val) {
          el.setAttribute(attr, stored[attr]!);
        }
      }
    };

    const walk = (container: Node, targetLang: PortalLang) => {
      isMutating = true;
      try {
        const walker = document.createTreeWalker(
          container,
          NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT
        );
        let current: Node | null = walker.currentNode;
        while (current) {
          if (current.nodeType === Node.TEXT_NODE) {
            processTextNode(current as Text, targetLang);
          } else if (current.nodeType === Node.ELEMENT_NODE) {
            processElementAttrs(current as Element, targetLang);
          }
          current = walker.nextNode();
        }
      } finally {
        isMutating = false;
      }
    };

    walk(root, lang);

    if (lang !== "en") {
      return;
    }

    const observer = new MutationObserver(() => {
      if (isMutating) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        walk(root, "en");
      });
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      // Restore original Ukrainian text if unmounted/toggled back to UA
      walk(root, "ua");
    };
  }, [lang, activeTab]);
}
