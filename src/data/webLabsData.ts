import type { LabCriterionCheck } from "../utils/htmlCssValidator";

export interface WebLabAssignment {
  id: string;
  number: number;
  topicId: string;
  titleUa: string;
  titleEn: string;
  subtitleUa: string;
  subtitleEn: string;
  goalUa: string;
  goalEn: string;
  difficultyUa: string;
  difficultyEn: string;
  estimatedMin: number;
  starterHtml: string;
  starterCss: string;
  criteria: LabCriterionCheck[];
}

export const WEB_LAB_ASSIGNMENTS: WebLabAssignment[] = [
  {
    id: "lab-01-semantic-html",
    number: 1,
    topicId: "top_1",
    titleUa: "ЛР №1 · Семантична розмітка HTML5 та WCAG",
    titleEn: "Lab #1 · Semantic HTML5 & WCAG",
    subtitleUa: "Структура документа, орієнтири <header>/<main>/<footer>, заголовки та alt",
    subtitleEn: "Document landmarks, heading hierarchy, and image alt attributes",
    goalUa:
      "Виправте стартовий макет візитівки студента: замініть узагальнені <div> на семантичні <header>, <main> і <footer>, додайте <article> та описовий атрибут alt для зображення.",
    goalEn:
      "Refactor the student card markup: replace generic <div> wrappers with <header>, <main>, and <footer>, wrap the profile block in <article>, and add a descriptive alt attribute to <img>.",
    difficultyUa: "Базовий рівень",
    difficultyEn: "Foundational",
    estimatedMin: 20,
    starterHtml: `<div class="header">
  <h1>Портфоліо студента коледжу</h1>
  <nav>
    <a href="#about">Про мене</a>
    <a href="#skills">Навички</a>
  </nav>
</div>

<div class="content">
  <div class="card">
    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Crect width='96' height='96' rx='16' fill='%23dbeafe'/%3E%3Ctext x='50%25' y='54%25' text-anchor='middle' font-family='sans-serif' font-size='28' fill='%231d4ed8'%3E121%3C/text%3E%3C/svg%3E">
    <h2>Олег Коваленко · Група К-31</h2>
    <p>Спеціальність 121 «Інженерія програмного забезпечення». Вивчаю HTML5 та CSS3.</p>
  </div>
</div>`,
    starterCss: `* {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 20px;
  background: #f8fafc;
  color: #0f172a;
}

header, .header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #cbd5e1;
}

nav a {
  margin-left: 12px;
  color: #1d4ed8;
  font-weight: 600;
  text-decoration: none;
}

.card {
  margin-top: 16px;
  padding: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}`,
    criteria: [
      {
        id: "l1-landmarks",
        labelUa: "Наявні семантичні теги <header>, <main> і <footer>",
        labelEn: "Semantic <header>, <main>, and <footer> landmarks exist",
        hintUa: "Замініть <div class=\"header\"> на <header>, <div class=\"content\"> на <main> і додайте <footer>.",
        hintEn: "Use <header>, <main>, and <footer> elements instead of generic <div> containers.",
        check: ({ doc }) =>
          Boolean(doc.querySelector("header")) &&
          Boolean(doc.querySelector("main")) &&
          Boolean(doc.querySelector("footer")),
      },
      {
        id: "l1-article",
        labelUa: "Картку профілю оформлено як <article> або <section>",
        labelEn: "Profile card wrapped in <article> or <section>",
        hintUa: "Огорніть картку профілю семантичним тегом <article> або <section>.",
        hintEn: "Wrap the profile card with <article> or <section>.",
        check: ({ doc }) => Boolean(doc.querySelector("article, section")),
      },
      {
        id: "l1-h1-h2",
        labelUa: "Дотримано ієрархії заголовків <h1> і <h2>",
        labelEn: "Proper <h1> and <h2> heading hierarchy",
        hintUa: "На сторінці має бути головний <h1> та підзаголовок <h2>.",
        hintEn: "Include one primary <h1> and a secondary <h2> heading.",
        check: ({ doc }) =>
          doc.querySelectorAll("h1").length === 1 && doc.querySelectorAll("h2").length >= 1,
      },
      {
        id: "l1-img-alt",
        labelUa: "Усі зображення <img> мають непорожній атрибут alt",
        labelEn: "Every <img> element has a non-empty alt attribute",
        hintUa: "Додайте alt=\"Аватар студента 121 ПЗ\" до тега <img>.",
        hintEn: "Add a descriptive alt attribute (e.g. alt=\"Student avatar\") to <img>.",
        check: ({ doc }) => {
          const imgs = Array.from(doc.querySelectorAll("img"));
          return (
            imgs.length > 0 &&
            imgs.every((img) => Boolean(img.getAttribute("alt")?.trim()))
          );
        },
      },
    ],
  },
  {
    id: "lab-02-flexbox-layout",
    number: 2,
    topicId: "top_2",
    titleUa: "ЛР №2 · Навігація та картки на CSS Flexbox",
    titleEn: "Lab #2 · Navigation & Cards with CSS Flexbox",
    subtitleUa: "Вирівнювання по головній і поперечній осях, flex-wrap та gap",
    subtitleEn: "Main/cross axis alignment, flex-wrap, and responsive gap",
    goalUa:
      "Створіть верхню панель навігації (рознесену по краях і вирівняну по центру) та адаптивний ряд із трьох карток дисциплін із перенесенням flex-wrap: wrap.",
    goalEn:
      "Build a top navigation bar with space-between and vertical centering, plus a responsive row of three course cards using flex-wrap: wrap and gap.",
    difficultyUa: "Середній рівень",
    difficultyEn: "Intermediate",
    estimatedMin: 25,
    starterHtml: `<header class="topbar">
  <span class="brand">Кабінет №58 · WEB</span>
  <nav class="menu">
    <a href="#lectures">Лекції</a>
    <a href="#labs">Практика</a>
    <a href="#tests">Тести</a>
  </nav>
</header>

<main class="cards">
  <article class="card">
    <h2>HTML5</h2>
    <p>Семантичні теги та структура сторінок.</p>
  </article>
  <article class="card">
    <h2>CSS Flexbox</h2>
    <p>Гнучке вирівнювання елементів у рядку та колонці.</p>
  </article>
  <article class="card">
    <h2>Доступність</h2>
    <p>Контрастність та навігація з клавіатури.</p>
  </article>
</main>`,
    starterCss: `* {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 20px;
  background: #f8fafc;
  color: #0f172a;
}

.topbar {
  padding: 12px 16px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  margin-bottom: 16px;
}

.brand {
  font-weight: 700;
}

.menu a {
  margin-left: 12px;
  color: #1d4ed8;
  text-decoration: none;
  font-weight: 600;
}

.cards {
  /* Додайте display: flex, flex-wrap та gap */
}

.card {
  padding: 16px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
}`,
    criteria: [
      {
        id: "l2-topbar-flex",
        labelUa: "Панель .topbar використовує Flexbox (space-between + center)",
        labelEn: ".topbar uses Flexbox with space-between and align-items: center",
        hintUa: "Додайте display: flex; justify-content: space-between; align-items: center; до .topbar.",
        hintEn: "Add display: flex; justify-content: space-between; align-items: center; to .topbar.",
        check: ({ css, domMetrics }) =>
          Boolean(domMetrics?.flexBetweenAndCentered) ||
          (/\.topbar[\s\S]*display\s*:\s*flex/i.test(css) &&
            /justify-content\s*:\s*space-between/i.test(css) &&
            /align-items\s*:\s*center/i.test(css)),
      },
      {
        id: "l2-cards-wrap",
        labelUa: "Контейнер .cards має display: flex та flex-wrap: wrap",
        labelEn: ".cards container uses display: flex and flex-wrap: wrap",
        hintUa: "Задайте для .cards властивості display: flex; flex-wrap: wrap; gap: 16px;.",
        hintEn: "Set display: flex; flex-wrap: wrap; and gap on .cards.",
        check: ({ css }) =>
          /\.cards[\s\S]*display\s*:\s*flex/i.test(css) &&
          /flex-wrap\s*:\s*wrap/i.test(css),
      },
      {
        id: "l2-gap",
        labelUa: "Між картками задано проміжок через gap (напр. 16px або 1rem)",
        labelEn: "Cards container specifies gap spacing",
        hintUa: "Додайте gap: 16px; (або 1rem) у правило .cards.",
        hintEn: "Add gap: 16px (or 1rem) inside .cards.",
        check: ({ css }) => /gap\s*:\s*[1-9]\d*(px|rem|em)/i.test(css),
      },
      {
        id: "l2-card-flex",
        labelUa: "Картки .card гнучкі (задано flex або flex-basis / min-width)",
        labelEn: ".card items specify flex sizing (flex or flex-basis)",
        hintUa: "Додайте flex: 1 1 180px; у правило .card, щоб картки рівномірно заповнювали рядок.",
        hintEn: "Add flex: 1 1 180px; to .card for fluid wrapping.",
        check: ({ css }) =>
          /\.card\s*\{[\s\S]*(flex\s*:|flex-basis\s*:|min-width\s*:)/i.test(css),
      },
    ],
  },
  {
    id: "lab-03-css-grid",
    number: 3,
    topicId: "top_2",
    titleUa: "ЛР №3 · Каталог проєктів на CSS Grid",
    titleEn: "Lab #3 · Project Catalog with CSS Grid",
    subtitleUa: "repeat(auto-fit, minmax), gap, span 2 та адаптивний @media",
    subtitleEn: "repeat(auto-fit, minmax), gap, span 2, and responsive @media",
    goalUa:
      "Побудуйте модульну сітку каталогу на CSS Grid з адаптивними колонками minmax, виділеною карткою на 2 колонки (grid-column: span 2) і медіазапитом для вузьких екранів.",
    goalEn:
      "Build a modular CSS Grid catalog with fluid minmax columns, a featured card spanning 2 columns, and a @media query for smaller viewports.",
    difficultyUa: "Середній рівень",
    difficultyEn: "Intermediate",
    estimatedMin: 30,
    starterHtml: `<main>
  <h1>Вітрина вебпроєктів студентів</h1>
  <section class="catalog">
    <article class="tile featured">
      <h2>01 · Головний проєкт</h2>
      <p>Інтерактивний розклад коледжу з експортом у календар.</p>
    </article>
    <article class="tile">
      <h2>02 · Калькулятор</h2>
      <p>Обчислення середнього балу ECTS.</p>
    </article>
    <article class="tile">
      <h2>03 · Галерея</h2>
      <p>Адаптивна фотосітка на CSS Grid.</p>
    </article>
    <article class="tile">
      <h2>04 · Тести</h2>
      <p>Перевірка знань із JavaScript.</p>
    </article>
  </section>
</main>`,
    starterCss: `* {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 20px;
  background: #f8fafc;
  color: #0f172a;
}

.catalog {
  /* Налаштуйте display: grid, grid-template-columns та gap */
}

.tile {
  padding: 16px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
}

.featured {
  background: #eff6ff;
  border-color: #93c5fd;
}`,
    criteria: [
      {
        id: "l3-grid-display",
        labelUa: "Контейнер .catalog має display: grid",
        labelEn: ".catalog uses display: grid",
        hintUa: "Додайте display: grid; у правило .catalog.",
        hintEn: "Set display: grid; on .catalog.",
        check: ({ css, domMetrics }) =>
          Boolean(domMetrics?.hasGridContainer) || /display\s*:\s*grid/i.test(css),
      },
      {
        id: "l3-grid-cols",
        labelUa: "Використано grid-template-columns з одиницями fr (напр. repeat(..., minmax(..., 1fr)))",
        labelEn: "Defines grid-template-columns with fr units",
        hintUa: "Задайте grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));.",
        hintEn: "Add grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));.",
        check: ({ css }) => /grid-template-columns\s*:[^;]*\d*fr/i.test(css),
      },
      {
        id: "l3-featured-span",
        labelUa: "Виділена картка .featured займає 2 колонки (grid-column: span 2)",
        labelEn: ".featured card spans 2 columns (grid-column: span 2)",
        hintUa: "Додайте grid-column: span 2; у правило .featured.",
        hintEn: "Add grid-column: span 2; to .featured.",
        check: ({ css }) => /grid-column\s*:\s*span\s+2/i.test(css),
      },
      {
        id: "l3-media-query",
        labelUa: "Додано медіазапит @media для адаптації на мобільному екрані",
        labelEn: "Includes responsive @media query for narrow screens",
        hintUa: "Додайте @media (max-width: 600px) { .featured { grid-column: span 1; } }.",
        hintEn: "Add @media (max-width: 600px) { .featured { grid-column: span 1; } }.",
        check: ({ css }) => /@media\s*\(/i.test(css),
      },
    ],
  },
  {
    id: "lab-04-accessible-form",
    number: 4,
    topicId: "top_1",
    titleUa: "ЛР №4 · Доступна HTML5-форма та стани :focus",
    titleEn: "Lab #4 · Accessible HTML5 Form & Focus States",
    subtitleUa: "Зв’язок <label for>, атрибути required/type, видимий :focus-visible",
    subtitleEn: "<label for> bindings, HTML5 validation, and :focus-visible ring",
    goalUa:
      "Зверстайте форму запису на консультацію викладача з повним зв’язком <label for> ↔ <input id>, HTML5-атрибутами валідації (required, type=\"email\") і контрастним стилем :focus.",
    goalEn:
      "Build an accessible consultation booking form with matching <label for> and input IDs, required/email validation attributes, and clear :focus styling.",
    difficultyUa: "Середній рівень",
    difficultyEn: "Intermediate",
    estimatedMin: 25,
    starterHtml: `<main>
  <section class="form-panel">
    <h1>Запис на консультацію</h1>
    <form>
      <div class="field">
        <label>Прізвище та ім’я</label>
        <input type="text" placeholder="Марія Савчук">
      </div>
      <div class="field">
        <label>Електронна пошта</label>
        <input type="text" placeholder="student@lnup.edu.ua">
      </div>
      <button type="submit">Надіслати заявку</button>
    </form>
  </section>
</main>`,
    starterCss: `* {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 20px;
  background: #f8fafc;
  color: #0f172a;
}

.form-panel {
  max-width: 440px;
  padding: 20px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 14px;
}

.field {
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

input {
  padding: 10px 12px;
  border: 1px solid #94a3b8;
  border-radius: 8px;
}

button {
  padding: 10px 18px;
  background: #1d4ed8;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
}`,
    criteria: [
      {
        id: "l4-labels-for",
        labelUa: "Усі поля <input> прив’язані до <label for=\"...\"> із відповідним id",
        labelEn: "Every <input> has a matching <label for=\"...\"> and id",
        hintUa: "Додайте id=\"name\" + <label for=\"name\"> та id=\"email\" + <label for=\"email\">.",
        hintEn: "Pair each <label for=\"...\"> with the matching <input id=\"...\">.",
        check: ({ doc }) => {
          const inputs = Array.from(doc.querySelectorAll("input"));
          return (
            inputs.length >= 2 &&
            inputs.every((inp) => {
              const id = inp.getAttribute("id")?.trim();
              if (!id) return false;
              return Boolean(doc.querySelector(`label[for="${id}"]`));
            })
          );
        },
      },
      {
        id: "l4-email-type",
        labelUa: "Поле пошти має type=\"email\" та атрибут required",
        labelEn: "Email input uses type=\"email\" and required",
        hintUa: "Змініть type=\"text\" другого поля на type=\"email\" та додайте required.",
        hintEn: "Change the email input to type=\"email\" and add required.",
        check: ({ doc }) =>
          Boolean(doc.querySelector('input[type="email"][required]')),
      },
      {
        id: "l4-focus-style",
        labelUa: "У CSS описано стан фокусу (:focus або :focus-visible)",
        labelEn: "CSS defines visible :focus or :focus-visible styling",
        hintUa: "Додайте input:focus, button:focus-visible { outline: 2px solid #1d4ed8; outline-offset: 2px; }.",
        hintEn: "Add :focus or :focus-visible outline styles for keyboard accessibility.",
        check: ({ css }) => /:(focus|focus-visible)\b/i.test(css),
      },
      {
        id: "l4-submit-btn",
        labelUa: "Форма містить <button type=\"submit\"> із текстом",
        labelEn: "Form includes a labeled <button type=\"submit\">",
        hintUa: "Переконайтеся, що всередині <form> є кнопка <button type=\"submit\">.",
        hintEn: "Keep <button type=\"submit\"> inside <form>.",
        check: ({ doc }) =>
          Boolean(doc.querySelector('form button[type="submit"]')?.textContent?.trim()),
      },
    ],
  },
  {
    id: "lab-05-responsive-landing",
    number: 5,
    topicId: "top_3",
    titleUa: "ЛР №5 · Підсумковий адаптивний лендінг (121 ПЗ)",
    titleEn: "Lab #5 · Capstone Responsive Landing (121 SE)",
    subtitleUa: "CSS-змінні (:root), Flexbox + Grid, медіазапити та семантика",
    subtitleEn: "CSS variables (:root), Flexbox + Grid, @media, and semantic landmarks",
    goalUa:
      "Створіть підсумкову сторінку спеціальності 121 ПЗ: використайте CSS-змінні у :root, поєднайте Flexbox-шапку та Grid-переваги, додайте адаптивний @media та чисту семантику HTML5.",
    goalEn:
      "Build a complete landing page for Specialty 121 SE using :root CSS custom properties, a Flexbox header, a CSS Grid features section, @media responsiveness, and semantic HTML5.",
    difficultyUa: "Підсумковий проєкт",
    difficultyEn: "Capstone",
    estimatedMin: 35,
    starterHtml: `<header class="site-header">
  <strong>Спеціальність 121 ПЗ · Стрийський коледж ЛНУП</strong>
  <nav>
    <a href="#program">Програма</a>
    <a href="#labs">Лабораторні</a>
  </nav>
</header>

<main>
  <section class="hero">
    <h1>Розробка сучасних вебзастосунків</h1>
    <p>Практичний курс із HTML5, CSS3, JavaScript та стандартів доступності.</p>
  </section>

  <section class="features">
    <article class="feature-card">
      <h2>Семантика</h2>
      <p>Чиста структура HTML5 для пошукових систем і скрінрідерів.</p>
    </article>
    <article class="feature-card">
      <h2>Адаптивність</h2>
      <p>Гнучкі макети на Flexbox та CSS Grid для всіх пристроїв.</p>
    </article>
    <article class="feature-card">
      <h2>Якість коду</h2>
      <p>Автоматична валідація й тестування компонентів.</p>
    </article>
  </section>
</main>

<footer>
  <p>Кабінет №58 · Навчальний портал</p>
</footer>`,
    starterCss: `:root {
  --accent: #1d4ed8;
  --surface: #ffffff;
  --bg: #f8fafc;
}

* {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 20px;
  background: var(--bg);
  color: #0f172a;
}

.site-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 14px;
  border-bottom: 1px solid #cbd5e1;
}

.site-header a {
  color: var(--accent);
  text-decoration: none;
  margin-left: 12px;
  font-weight: 600;
}

.hero {
  margin: 20px 0;
  padding: 20px;
  background: var(--surface);
  border: 1px solid #cbd5e1;
  border-radius: 14px;
}

/* Додайте .features із display: grid, .feature-card та @media */`,
    criteria: [
      {
        id: "l5-css-vars",
        labelUa: "Використано CSS-змінні у :root та var(--...)",
        labelEn: "Uses CSS custom properties in :root and var(--...)",
        hintUa: "Збережіть базові кольори або відступи у :root та застосуйте через var(--accent).",
        hintEn: "Declare variables in :root and reference them with var(--...).",
        check: ({ css }) => /:root\s*\{[\s\S]*--[a-zA-Z0-9_-]+/i.test(css) && /var\(--/i.test(css),
      },
      {
        id: "l5-flex-and-grid",
        labelUa: "Поєднано обидві технології: Flexbox і CSS Grid",
        labelEn: "Combines both CSS Flexbox and CSS Grid layouts",
        hintUa: "Залиште display: flex у .site-header і додайте display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; до .features.",
        hintEn: "Keep display: flex on .site-header and add display: grid to .features.",
        check: ({ css }) =>
          /display\s*:\s*flex/i.test(css) && /display\s*:\s*grid/i.test(css),
      },
      {
        id: "l5-landmarks",
        labelUa: "Повна семантика: <header>, <nav>, <main>, <section>, <footer>",
        labelEn: "Complete semantic structure (<header>, <nav>, <main>, <section>, <footer>)",
        hintUa: "Переконайтеся, що збережено всі 5 семантичних орієнтирів.",
        hintEn: "Include <header>, <nav>, <main>, <section>, and <footer>.",
        check: ({ doc }) =>
          Boolean(doc.querySelector("header")) &&
          Boolean(doc.querySelector("nav")) &&
          Boolean(doc.querySelector("main")) &&
          Boolean(doc.querySelector("section")) &&
          Boolean(doc.querySelector("footer")),
      },
      {
        id: "l5-media",
        labelUa: "Додано адаптивний @media запит",
        labelEn: "Includes responsive @media breakpoint",
        hintUa: "Додайте @media (max-width: 640px) { .site-header { flex-direction: column; align-items: flex-start; gap: 8px; } }.",
        hintEn: "Add @media (max-width: 640px) to adapt the header on mobile screens.",
        check: ({ css }) => /@media\s*\(/i.test(css),
      },
    ],
  },
];
