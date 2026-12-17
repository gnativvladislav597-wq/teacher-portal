import type { DisciplineChecklist, PortalState, TeacherProfile, UserAccount } from "../types";

export const DEFAULT_TEACHER_PROFILE_ID = "t-101";

export const DEFAULT_TEACHER_PROFILE: TeacherProfile = {
  id: DEFAULT_TEACHER_PROFILE_ID,
  name: "Гаркот Тетяна Миколаївна",
  position: "Викладач вищої категорії",
  photoUrl: "/assets/aistudio/harkot_037d6ee1.png",
  email: "harkot@stryi-college.edu.ua",
  department: "Циклова комісія комп’ютерних дисциплін",
  location: "м. Стрий, вул. Львівська, 169 · Кабінет №58",
  bio: "Викладач вищої категорії, завідувач кабінету №58 комп’ютерної схемотехніки, архітектури ПК та сучасних вебтехнологій ВСП «Стрийський фаховий коледж Львівського національного університету природокористування».",
  education:
    "У 2005 році закінчила Житомирський державний технологічний університет (ЖДТУ) за спеціальністю комп’ютерного профілю. Систематично підвищує кваліфікацію у сфері вебдизайну, проєктування баз даних, доступності цифрових ресурсів (WCAG 2.1) та методик STEM-освіти.",
  disciplines: [
    "WEB-технології та WEB-дизайн",
    "Організація баз даних та знань",
    "Інформатика та комп’ютерна схемотехніка",
  ],
  consultationHours:
    "щовівторка та щочетверга з 14:30 до 16:00 (очно в коледжі або онлайн через Google Meet за попереднім записом).",
};

export function getShortTeacherName(fullName?: string): string {
  const cleaned = (fullName || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "Гаркот Т. М.";
  const parts = cleaned.split(" ");
  if (parts.length === 1) return parts[0];
  const surname = parts[0];
  const initials = parts
    .slice(1, 3)
    .map((p) => (p[0] ? `${p[0].toUpperCase()}.` : ""))
    .filter(Boolean)
    .join(" ");
  return initials ? `${surname} ${initials}` : surname;
}

export function createStarterTeacherProfile(user: UserAccount): TeacherProfile {
  const id = String(user.uid || user.id || `t-${Date.now()}`);
  const dept = user.department?.trim() || "Циклова комісія комп’ютерних дисциплін";
  return {
    id,
    ownerUid: user.uid,
    name: user.name,
    position: "Викладач фахових дисциплін",
    photoUrl: user.photoUrl || "",
    email: user.email,
    department: dept,
    location: "м. Стрий, вул. Львівська, 169 · Кабінет №58",
    bio: `${user.name} — викладач ВСП «Стрийський фаховий коледж ЛНУП». Заповніть коротку біографію, напрями викладання та завантажте фото профілю.`,
    education: "Вища профільна освіта. Підвищення кваліфікації з цифрових освітніх технологій та методики викладання.",
    disciplines: user.department ? [user.department] : ["WEB-технології та WEB-дизайн"],
    consultationHours: "за попереднім записом (очно в коледжі або онлайн через Google Meet).",
  };
}

export function resolveActiveTeacherProfile(state: PortalState): TeacherProfile {
  const profiles = state.teacherProfiles ?? {};
  if (state.currentUser?.role === "teacher") {
    const uid = state.currentUser.uid;
    const accId = String(state.currentUser.id);
    const byId = profiles[accId] || (uid ? profiles[uid] : undefined);
    if (byId) return byId;
    const byOwner = uid ? Object.values(profiles).find((p) => p.ownerUid === uid) : undefined;
    if (byOwner) return byOwner;
    const byEmail = Object.values(profiles).find(
      (p) => p.email.toLowerCase() === state.currentUser!.email.toLowerCase()
    );
    if (byEmail) return byEmail;
    return createStarterTeacherProfile(state.currentUser);
  }
  if (state.activeTeacherProfileId && profiles[state.activeTeacherProfileId]) {
    return profiles[state.activeTeacherProfileId];
  }
  if (profiles[DEFAULT_TEACHER_PROFILE_ID]) {
    return profiles[DEFAULT_TEACHER_PROFILE_ID];
  }
  const first = Object.values(profiles)[0];
  return first ?? DEFAULT_TEACHER_PROFILE;
}

export const ACCOUNTS: Record<"teacher" | "student" | "parent", UserAccount> = {
  teacher: {
    id: DEFAULT_TEACHER_PROFILE_ID,
    email: "harkot@stryi-college.edu.ua",
    name: "Гаркот Тетяна Миколаївна",
    role: "teacher",
    roleLabel: "Викладач",
    avatar: "ГТ",
    photoUrl: "/assets/aistudio/harkot_037d6ee1.png",
    department: "Кабінет №58 · Комп’ютерна схемотехніка та інформатика",
  },
  student: {
    id: 105,
    email: "petrenko.a@student.stryi-college.edu.ua",
    name: "Петренко Артем Володимирович",
    role: "student",
    roleLabel: "Студент",
    avatar: "ПА",
    group: "K-31",
    book: "К-3105",
  },
  parent: {
    id: "p-105",
    email: "petrenko.v@parent.stryi-college.edu.ua",
    name: "Петренко Володимир Михайлович",
    role: "parent",
    roleLabel: "Батько",
    avatar: "ПВ",
    studentId: 105,
    studentName: "Петренко Артем Володимирович",
  },
};

export const K41_NAMES: string[] = [
  "Бабій Максим Олегович",
  "Бацай Олександр Андрійович",
  "Бондаренко Олександр Ростиславович",
  "Боросовський Іван Романович",
  "Гнатів Владислав Васильович",
  "Гордінець Андрій Володимирович",
  "Гоцак Роман Володимирович",
  "Гук Євген Володимирович",
  "Забранюк Артем Олексійович",
  "Каличак Іван Ігорович",
  "Карпин Любов Іванівна",
  "Кобільник Максим Степанович",
  "Ковалишин Максим Васильович",
  "Козак Андріана Володимирівна",
  "Козак Володимир Ярославович",
  "Курпіта Василь Петрович",
  "Ладичак Іванна Василівна",
  "Лесняк Євген Мар’янович",
  "Небещанська Христина Володимирівна",
  "Никитюк Надія Борисівна",
  "Одинак Богдан Володимирович",
  "Оріховський Святослав Назарович",
  "Павлюх Роман Богданович",
  "Пашко Ростислав Володимирович",
  "Прокопчук Максим Миколайович",
  "Путято Ігор Віталійович",
  "Пшебетевська Діана Сергіївна",
  "Ревеняла Богдан Анатолійович",
  "Романишин Володимир Михайлович",
  "Савчин Андрій Михайлович",
  "Смуток Іван Васильович",
  "Солиган Владислав Андрійович",
  "Солонинка Максим Іванович",
  "Тронь Михайло Васильович",
  "Федько Павло-Назар Іванович",
  "Фішко Артур Віталійович",
  "Шиврін Арсен Михайлович",
  "Якіш Андрій Васильович",
];

export const DISCIPLINES: DisciplineChecklist[] = [
  {
    id: "web",
    title: "WEB-технології та WEB-дизайн",
    topics: [
      "HTML5 і семантична розмітка",
      "CSS3: Flexbox, Grid, адаптивність",
      "JavaScript і робота з DOM",
      "UI/UX та доступність (WCAG)",
    ],
    practical: "Створити адаптивну сторінку-портфоліо з використанням Flexbox та Grid.",
    selfStudy: "Провести аудит доступності сайту за стандартом WCAG 2.1.",
  },
  {
    id: "informatics",
    title: "Інформатика",
    topics: [
      "Інформація та апаратне забезпечення",
      "Текстові й табличні процесори",
      "Комп’ютерні мережі та кібербезпека",
      "Основи алгоритмізації",
    ],
    practical: "Опрацювати дані в електронній таблиці з побудовою діаграми.",
    selfStudy: "Підготувати пам’ятку з кібергігієни та захисту паролів.",
  },
  {
    id: "databases",
    title: "Організація баз даних та знань",
    topics: [
      "Модель «сутність — зв’язок» (ER)",
      "Реляційна модель і нормалізація",
      "Мова SQL: запити та з’єднання",
      "Бази знань і правила виведення",
    ],
    practical: "Спроєктувати БД бібліотеки та написати вибірки SQL із JOIN.",
    selfStudy: "Описати базу знань для простої експертної системи.",
  },
];

export const GLOSSARY_TERMS: Array<{ term: string; def: string; category: string }> = [
  { term: "HTML", def: "Мова розмітки, що описує структуру вебсторінки.", category: "WEB" },
  { term: "CSS", def: "Мова стилів, що задає вигляд і компонування вебсторінки.", category: "WEB" },
  { term: "JavaScript", def: "Мова програмування, що робить сторінку інтерактивною.", category: "WEB" },
  { term: "DOM", def: "Об’єктна модель документа: дерево елементів сторінки.", category: "WEB" },
  { term: "Адаптивний дизайн", def: "Підхід, за якого макет підлаштовується під ширину екрана.", category: "WEB" },
  { term: "WCAG 2.1", def: "Міжнародні рекомендації щодо доступності вебконтенту.", category: "WEB" },
  { term: "Алгоритм", def: "Скінченна послідовність чітких кроків для розв’язання задачі.", category: "Інформатика" },
  { term: "IP-адреса", def: "Унікальний числовий ідентифікатор пристрою в мережі.", category: "Інформатика" },
  { term: "Фішинг", def: "Вид шахрайства для викрадення паролів та персональних даних.", category: "Інформатика" },
  { term: "База даних", def: "Упорядкований набір структурованих даних, що зберігається разом.", category: "БД та знання" },
  { term: "СУБД", def: "Програмна система для створення й керування базами даних.", category: "БД та знання" },
  { term: "Первинний ключ", def: "Поле або набір полів, що однозначно ідентифікує запис таблиці.", category: "БД та знання" },
  { term: "Зовнішній ключ", def: "Поле, що посилається на первинний ключ іншої таблиці.", category: "БД та знання" },
  { term: "Нормалізація", def: "Упорядкування таблиць для усунення надлишковості даних.", category: "БД та знання" },
  { term: "SQL", def: "Мова структурованих запитів до реляційних баз даних.", category: "БД та знання" },
  { term: "База знань", def: "Набір фактів і правил виведення для інтелектуальних систем.", category: "БД та знання" },
];

export const SANDBOX_TEMPLATES: Record<
  string,
  { title: string; html: string; css: string; js: string }
> = {
  flexbox: {
    title: "Flexbox Layout Card",
    html: `<div class="row">\n  <div class="card green">Картка 1</div>\n  <div class="card blue">Картка 2</div>\n  <div class="card amber">Картка 3</div>\n</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 20px; }\n.row { display: flex; gap: 12px; flex-wrap: wrap; }\n.card { flex: 1 1 120px; color: white; padding: 16px; border-radius: 10px; font-weight: 600; }\n.green { background: #059669; } .blue { background: #2563eb; } .amber { background: #d97706; }`,
    js: `console.log("Flexbox шаблон завантажено!");`,
  },
  counter: {
    title: "JS Interactive Counter",
    html: `<h2>Інтерактивний лічильник</h2>\n<button id="btn">Натисни: 0</button>`,
    css: `body { font-family: system-ui, sans-serif; padding: 20px; }\nbutton { padding: 10px 20px; font-size: 16px; background: #1d4ed8; color: white; border: none; border-radius: 8px; cursor: pointer; }`,
    js: `let count = 0;\nconst btn = document.getElementById("btn");\nbtn.onclick = () => {\n  count++;\n  btn.innerText = "Натисни: " + count;\n  console.log("Значення:", count);\n};`,
  },
  dom: {
    title: "DOM Dynamic List",
    html: `<h2>Список завдань</h2>\n<form id="f"><input id="inp" placeholder="Нове завдання" autocomplete="off"> <button>Додати</button></form>\n<ul id="list"></ul>`,
    css: `body { font-family: system-ui, sans-serif; padding: 20px; }\nli { cursor: pointer; padding: 4px 0; }\nli.done { text-decoration: line-through; color: #94a3b8; }`,
    js: `const list = document.getElementById("list");\ndocument.getElementById("f").addEventListener("submit", e => {\n  e.preventDefault();\n  const inp = document.getElementById("inp");\n  const text = inp.value.trim();\n  if (!text) return;\n  const li = document.createElement("li");\n  li.textContent = text;\n  li.onclick = () => li.classList.toggle("done");\n  list.appendChild(li);\n  console.log("Додано:", text);\n  inp.value = "";\n});`,
  },
  grid: {
    title: "CSS Grid Responsive Gallery",
    html: `<div class="gallery">\n  <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div>\n</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; }\n.gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; }\n.gallery div { background: #1e40af; color: #fff; height: 90px; border-radius: 10px; display: grid; place-items: center; font-weight: 700; }`,
    js: `console.info("Перемикайте ширину перегляду кнопками телефон / планшет / ПК");`,
  },
  canvas: {
    title: "Canvas Particle Animation",
    html: `<canvas id="c" width="460" height="280"></canvas>`,
    css: `body { margin: 0; background: #0f172a; } canvas { display: block; max-width: 100%; }`,
    js: `const c = document.getElementById("c"), ctx = c.getContext("2d");\nconst dots = Array.from({ length: 48 }, () => ({\n  x: Math.random() * c.width, y: Math.random() * c.height,\n  vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2, r: 2 + Math.random() * 2.5\n}));\nfunction frame() {\n  ctx.fillStyle = "rgba(15,23,42,.25)";\n  ctx.fillRect(0, 0, c.width, c.height);\n  for (const d of dots) {\n    d.x = (d.x + d.vx + c.width) % c.width;\n    d.y = (d.y + d.vy + c.height) % c.height;\n    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7);\n    ctx.fillStyle = "hsl(" + (d.x / c.width * 360) + ",80%,60%)"; ctx.fill();\n  }\n  requestAnimationFrame(frame);\n}\nframe();\nconsole.log("Canvas анімацію запущено");`,
  },
  blank: { title: "", html: "", css: "", js: "" },
};

export function createInitialState(): PortalState {
  const k41Students = [...K41_NAMES]
    .sort((a, b) => a.localeCompare(b, "uk"))
    .map((name, i) => ({
      id: 401 + i,
      name,
      book: `К-41${String(i + 1).padStart(2, "0")}`,
      scores: { top_1: 82 + (i % 15), top_2: 78 + (i % 18) },
    }));

  return {
    lang: "ua",
    colorTheme: "default",
    visualMode: "normal",
    colorBlindMode: "none",
    fontScale: "100",
    dyslexiaFont: false,
    reducedMotion: false,
    bigCursor: false,
    readingRuler: false,
    readingSpotlight: false,
    ttsRate: 1,
    ttsPitch: 1,
    ttsPauseMs: 280,
    ttsVoiceUri: "auto",
    currentUser: ACCOUNTS.teacher,
    registeredUsers: [],
    activeTab: "dashboard",
    selectedGroup: "K-31",
    gradeScale: "100",
    groups: [
      { key: "K-31", code: "К-31", name: "К-31 (Інженерія ПЗ · 3 курс)" },
      { key: "K-41", code: "К-41", name: "К-41 (Інженерія ПЗ · 4 курс)" },
      { key: "VP-21", code: "ВП-21", name: "ВП-21 (Веб-розробка · 2 курс)" },
      { key: "P-41", code: "П-41", name: "П-41 (Прикладна комп’ютеризація)" },
    ],
    journals: [
      { id: "j-default", subject: "WEB-технології та WEB-дизайн", group: "K-31" },
      { id: "j-db", subject: "Організація баз даних та знань", group: "K-31" },
      { id: "j-k41", subject: "WEB-технології та WEB-дизайн", group: "K-41" },
      { id: "j-vp21", subject: "Інформатика", group: "VP-21" },
      { id: "j-p41", subject: "WEB-технології та WEB-дизайн", group: "P-41" },
    ],
    activeJournalId: "j-default",
    studentsData: {
      "K-31": [
        { id: 101, name: "Бойко Тарас Ігорович", book: "К-3101", scores: { top_1: 95, top_2: 90, top_3: 88 } },
        { id: 102, name: "Гнатюк Денис Васильович", book: "К-3102", scores: { top_1: 75, top_2: 80, top_3: 70 } },
        { id: 103, name: "Коваль Віталій Олександрович", book: "К-3103", scores: { top_1: 98, top_2: 96, top_3: 100 } },
        { id: 104, name: "Мельник Анастасія Сергіївна", book: "К-3104", scores: { top_1: 65, top_2: 70, top_3: 58 } },
        { id: 105, name: "Петренко Артем Володимирович", book: "К-3105", scores: { top_1: 90, top_2: 92, top_3: 94 } },
        { id: 106, name: "Шевченко Олена Михайлівна", book: "К-3106", scores: { top_1: 85, top_2: 88, top_3: 90 } },
      ],
      "K-41": k41Students,
      "VP-21": [
        { id: 201, name: "Андрієнко Маркіян", book: "ВП-2101", scores: { top_4: 85, top_2: 80 } },
        { id: 202, name: "Василенко Софія", book: "ВП-2102", scores: { top_4: 90, top_2: 95 } },
      ],
      "P-41": [{ id: 301, name: "Дмитренко Ігор", book: "П-4101", scores: { top_1: 92, top_2: 94 } }],
    },
    topics: [
      {
        id: "top_1",
        title: "Тема 1. Вступ до HTML5 & Семантична розмітка",
        type: "lecture",
        date: "01.09",
        subject: "WEB-технології та WEB-дизайн",
        journalId: "j-default",
        desc: "Основи семантичних тегів HTML5, структура документа та вимоги доступності.",
      },
      {
        id: "top_2",
        title: "Лабораторна 1. CSS Flexbox Layout",
        type: "lab",
        date: "08.09",
        deadline: "2026-12-18",
        subject: "WEB-технології та WEB-дизайн",
        journalId: "j-default",
        desc: "Побудова адаптивних карток інтерфейсу за допомогою Flexbox.",
      },
      {
        id: "top_3",
        title: "Тема 3. CSS Grid & Responsive UI",
        type: "lecture",
        date: "15.09",
        deadline: "2026-12-22",
        subject: "WEB-технології та WEB-дизайн",
        journalId: "j-default",
        desc: "Двовимірні сітки CSS Grid, медіа-запити та адаптивність під мобільні пристрої.",
      },
      {
        id: "top_4",
        title: "Лабораторна 1. Табличні процесори та діаграми",
        type: "lab",
        date: "12.09",
        deadline: "2026-12-20",
        subject: "Інформатика",
        journalId: "j-vp21",
        desc: "Опрацювання статистичних даних в електронних таблицях, формули й візуалізація.",
      },
      {
        id: "top_5",
        title: "МКР №1. Реляційна модель та SQL JOIN",
        type: "exam",
        date: "24.09",
        deadline: "2026-12-24",
        subject: "Організація баз даних та знань",
        journalId: "j-db",
        desc: "Модульна контрольна робота з нормалізації БД та складних запитів SELECT.",
      },
    ],
    attendanceSessions: [
      {
        id: "att-1",
        date: "2026-12-08",
        label: "08.12 · Лекція 1",
        group: "K-31",
        records: { 101: "П", 102: "П", 103: "П", 104: "Н", 105: "П", 106: "П" },
      },
      {
        id: "att-2",
        date: "2026-12-10",
        label: "10.12 · ЛР №1",
        group: "K-31",
        records: { 101: "П", 102: "ПП", 103: "П", 104: "Н", 105: "П", 106: "П" },
      },
      {
        id: "att-3",
        date: "2026-12-12",
        label: "12.12 · Семінар",
        group: "K-31",
        records: { 101: "П", 102: "П", 103: "П", 104: "П", 105: "ПП", 106: "П" },
      },
      {
        id: "att-4",
        date: "2026-12-14",
        label: "14.12 · Практика",
        group: "K-31",
        records: { 101: "П", 102: "Н", 103: "П", 104: "Н", 105: "П", 106: "П" },
      },
      {
        id: "att-k41-1",
        date: "2026-12-09",
        label: "09.12 · Лекція",
        group: "K-41",
        records: Object.fromEntries(k41Students.map((s, idx) => [s.id, idx % 9 === 0 ? "Н" : "П"])),
      },
      {
        id: "att-k41-2",
        date: "2026-12-13",
        label: "13.12 · ЛР №1",
        group: "K-41",
        records: Object.fromEntries(k41Students.map((s, idx) => [s.id, idx % 7 === 0 ? "ПП" : "П"])),
      },
      {
        id: "att-vp21-1",
        date: "2026-12-11",
        label: "11.12 · ЛР №1",
        group: "VP-21",
        records: { 201: "П", 202: "П" },
      },
    ],
    submissions: [
      {
        id: "sub-1",
        kind: "github",
        studentId: 105,
        studentName: "Петренко Артем Володимирович",
        topicId: "top_2",
        topicTitle: "Лабораторна 1. CSS Flexbox Layout",
        url: "https://github.com/petrenko/flexbox-card-demo",
        date: "2026-12-10",
        status: "approved",
        score: 92,
        feedback: "Охайне вирівнювання карток та коректний flex-wrap.",
      },
      {
        id: "sub-2",
        kind: "sandbox",
        studentId: 102,
        studentName: "Гнатюк Денис Васильович",
        topicId: "top_2",
        topicTitle: "Лабораторна 1. CSS Flexbox Layout",
        url: null,
        date: "2026-12-13",
        status: "pending",
        score: null,
        feedback: "",
        code: {
          html: `<section class="cards">\n  <article class="card">HTML5</article>\n  <article class="card">CSS3 Grid</article>\n  <article class="card">JavaScript</article>\n</section>`,
          css: `body { font-family: sans-serif; padding: 20px; }\n.cards { display: flex; gap: 12px; flex-wrap: wrap; }\n.card { flex: 1 1 130px; padding: 18px; border-radius: 10px; background: #1e293b; color: #f8fafc; font-weight: 700; text-align: center; }`,
          js: `console.log("Роботу підготовлено до перевірки викладачем");`,
        },
      },
    ],
    flashcards: [
      {
        id: 1,
        q: "У чому головна відмінність між CSS Flexbox та CSS Grid?",
        a: "Flexbox є одновимірною системою (рядок або колонка), а Grid — двовимірною (рядки та колонки одночасно).",
        subject: "WEB",
      },
      {
        id: 2,
        q: "Що повертає асинхронна функція async function?",
        a: "Вона завжди повертає об’єкт Promise.",
        subject: "WEB",
      },
      {
        id: 3,
        q: "Яка різниця між первинним і зовнішнім ключем у БД?",
        a: "Первинний ключ унікально ідентифікує рядок у таблиці, а зовнішній посилається на первинний ключ іншої таблиці для зв’язку.",
        subject: "БД",
      },
      {
        id: 4,
        q: "Метод querySelector повертає...",
        a: "Перший елемент DOM, який відповідає вказаному CSS-селектору.",
        subject: "WEB",
      },
    ],
    flashcardsMasteredIds: [1, 2],
    timetable: [
      {
        id: "tt-1",
        day: "Вівторок",
        time: "08:30 - 09:50",
        num: 1,
        subject: "WEB-технології та WEB-дизайн",
        group: "К-31",
        room: "Каб. 58",
        teacher: "Гаркот Т. М.",
        status: "completed",
        link: "https://meet.google.com",
      },
      {
        id: "tt-2",
        day: "Вівторок",
        time: "10:05 - 11:25",
        num: 2,
        subject: "Організація баз даних та знань",
        group: "К-31",
        room: "Каб. 58",
        teacher: "Гаркот Т. М.",
        status: "live",
        link: "https://meet.google.com",
      },
      {
        id: "tt-3",
        day: "Вівторок",
        time: "11:40 - 13:00",
        num: 3,
        subject: "Інформатика",
        group: "ВП-21",
        room: "Каб. 58",
        teacher: "Гаркот Т. М.",
        status: "next",
        link: "https://meet.google.com",
      },
    ],
    calendarEvents: [
      {
        id: "ev-1",
        title: "Консультація з WEB-технологій та підготовка до ЛР",
        date: "2026-12-15",
        time: "14:30",
        type: "consultation",
        group: "Усі",
        subject: "WEB-технології та WEB-дизайн",
        location: "Каб. 58 / Ауд. 214",
        description: "Розбір питань щодо Flexbox, Grid та адаптивної верстки.",
        author: "Гаркот Т. М.",
      },
      {
        id: "ev-2",
        title: "Консультація з БД та перевірка ER-діаграм",
        date: "2026-12-17",
        time: "14:30",
        type: "consultation",
        group: "К-31",
        subject: "Організація баз даних та знань",
        location: "Каб. 58 / Google Meet",
        description: "Індивідуальні поради щодо нормалізації таблиць до 3НФ та SQL JOIN.",
        author: "Гаркот Т. М.",
      },
      {
        id: "ev-3",
        title: "Підсумковий захист практичних проєктів (К-41)",
        date: "2026-12-21",
        time: "10:05",
        type: "exam",
        group: "К-41",
        subject: "WEB-технології та WEB-дизайн",
        location: "Каб. 58",
        description: "Захист курсових та індивідуальних вебзастосунків.",
        author: "Гаркот Т. М.",
      },
      {
        id: "ev-4",
        title: "Коледжний хакатон «Digital LNUP Stryi»",
        date: "2026-12-23",
        time: "13:00",
        type: "event",
        group: "Усі",
        subject: "Спеціальність 121 ПЗ",
        location: "Актова зала / Каб. 58",
        description: "Командні змагання зі швидкого прототипування вебсервісів.",
        author: "Гаркот Т. М.",
      },
      {
        id: "ev-5",
        title: "Перездача заборгованостей та виставлення семестрових",
        date: "2026-12-26",
        time: "11:40",
        type: "exam",
        group: "Усі",
        subject: "Усі дисципліни",
        location: "Каб. 58",
        description: "Остаточне заповнення відомості Н-5.01 перед заліковою сесією.",
        author: "Гаркот Т. М.",
      },
    ],
    capstones: [
      {
        id: "c-1",
        studentName: "Петренко Артем Володимирович",
        group: "К-31",
        title: "Інтерактивна платформа електронного освітнього простору коледжу",
        repo: "https://github.com/petrenko/teacher-portal",
        demo: "https://stryi-portal.vercel.app",
        scores: { code: 24, arch: 23, ui: 25, defense: 22 },
        total: 94,
      },
      {
        id: "c-2",
        studentName: "Коваль Віталій Олександрович",
        group: "К-31",
        title: "Система обліку та нормалізації даних бібліотечного фонду (SQL + React)",
        repo: "https://github.com/koval/library-db",
        demo: "https://library-db-demo.vercel.app",
        scores: { code: 25, arch: 24, ui: 23, defense: 24 },
        total: 96,
      },
    ],
    tests: [
      {
        id: "t-1",
        title: "Тест 1. Основи CSS Flexbox & Layouts",
        discipline: "WEB-технології та WEB-дизайн",
        duration: 15,
        questions: [
          {
            q: "Яка CSS-властивість вмикає Flexbox контейнер?",
            opts: ["display: flex;", "position: absolute;", "float: left;", "flex: 1;"],
            correct: 0,
          },
          {
            q: "Яка властивість вирівнює елементи вздовж головної осі Flexbox?",
            opts: ["align-items", "justify-content", "flex-direction", "align-content"],
            correct: 1,
          },
          {
            q: "Яке значення flex-direction встановлене за замовчуванням?",
            opts: ["column", "row-reverse", "row", "column-reverse"],
            correct: 2,
          },
        ],
      },
      {
        id: "t-2",
        title: "Тест 2. Основи SQL та реляційної моделі",
        discipline: "Організація баз даних та знань",
        duration: 10,
        questions: [
          {
            q: "Яке ключове слово SQL фільтрує рядки перед групуванням?",
            opts: ["GROUP BY", "WHERE", "ORDER BY", "HAVING"],
            correct: 1,
          },
          {
            q: "Який оператор з’єднує записи з двох таблиць за спільним ключем?",
            opts: ["MERGE", "UNION", "JOIN", "SPLIT"],
            correct: 2,
          },
        ],
      },
    ],
    assignments: [
      {
        id: "a-1",
        testId: "t-1",
        targetType: "group",
        targetVal: "K-31",
        deadline: "2026-12-20 23:59",
        doneCount: 4,
        avgScore: 92,
        completedBy: {},
      },
      {
        id: "a-2",
        testId: "t-2",
        targetType: "group",
        targetVal: "K-31",
        deadline: "2026-12-24 23:59",
        doneCount: 2,
        avgScore: 88,
        completedBy: {},
      },
    ],
    docs: [
      {
        id: "doc-1",
        title: "Робоча програма дисципліни «WEB-технології та WEB-дизайн»",
        discipline: "WEB-технології та WEB-дизайн",
        group: "Спеціальність 121 ПЗ",
        type: "Робоча програма",
        size: "1.8 МБ",
        date: "01.09.2026",
        summary: "Повний тематичний план лекцій, лабораторних робіт та критеріїв оцінювання на 5 семестр.",
        author: "Гаркот Т. М.",
        creditsEcts: 4,
        hoursTotal: 120,
        pinned: true,
        attachments: [],
      },
      {
        id: "doc-2",
        title: "Робоча програма дисципліни «Організація баз даних та знань»",
        discipline: "Організація баз даних та знань",
        group: "Спеціальність 121 ПЗ",
        type: "Робоча програма",
        size: "1.4 МБ",
        date: "01.09.2026",
        summary: "Проєктування ER-моделей, нормалізація до 3НФ, SQL-практикум та моделі баз знань.",
        author: "Гаркот Т. М.",
        creditsEcts: 3.5,
        hoursTotal: 105,
        pinned: false,
        attachments: [],
      },
      {
        id: "doc-3",
        title: "Паспорт кабінету №58 (Комп’ютерна схемотехніка та архітектура ПК)",
        discipline: "Інформатика",
        group: "ВСП «Стрийський фаховий коледж ЛНУП»",
        type: "Паспорт кабінету",
        size: "920 КБ",
        date: "15.09.2026",
        summary: "Перелік обладнання, інструкції з охорони праці та графік роботи кабінету.",
        author: "Гаркот Т. М.",
        pinned: false,
        attachments: [],
      },
    ],
    notifications: [
      {
        id: "n-1",
        title: "Робота очікує перевірки",
        text: "Гнатюк Денис надіслав код зі Sandbox до ЛР №1 (CSS Flexbox).",
        date: "Сьогодні",
        read: false,
      },
      {
        id: "n-2",
        title: "Нагадування про МКР",
        text: "Модульний контроль з БД для групи К-31 заплановано до 24.12.",
        date: "Вчора",
        read: false,
      },
    ],
    parentMessages: [
      {
        id: "pm-1",
        sender: "Гаркот Тетяна Миколаївна (Викладач)",
        text: "Доброго дня! Артем демонструє стабільно високі результати у практичних роботах із Flexbox та Grid.",
        date: "10.12.2026",
      },
    ],
    completedChecklistIds: ["web:0", "web:1", "databases:0"],
    teacherProfiles: {
      [DEFAULT_TEACHER_PROFILE_ID]: DEFAULT_TEACHER_PROFILE,
    },
    activeTeacherProfileId: DEFAULT_TEACHER_PROFILE_ID,
    sandboxDraft: {
      tpl: "flexbox",
      title: SANDBOX_TEMPLATES.flexbox.title,
      html: SANDBOX_TEMPLATES.flexbox.html,
      css: SANDBOX_TEMPLATES.flexbox.css,
      js: SANDBOX_TEMPLATES.flexbox.js,
    },
  };
}
