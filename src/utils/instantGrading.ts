import type { PortalLang, RubricCriterion, RubricEvaluation, SubmissionItem } from "../types";

export interface InstantScorePreset {
  score: number;
  ects: string;
  labelUa: string;
  labelEn: string;
}

export const INSTANT_SCORE_PRESETS: InstantScorePreset[] = [
  { score: 95, ects: "A", labelUa: "Відмінно", labelEn: "Excellent" },
  { score: 85, ects: "B", labelUa: "Добре+", labelEn: "Very Good" },
  { score: 75, ects: "C", labelUa: "Добре", labelEn: "Good" },
  { score: 65, ects: "D", labelUa: "Задовільно", labelEn: "Satisfactory" },
];

export const FEEDBACK_QUICK_TEMPLATES: Array<{
  id: string;
  labelUa: string;
  labelEn: string;
  textUa: string;
  textEn: string;
  tone: "approved" | "revision";
}> = [
  {
    id: "clean-complete",
    labelUa: "Все чітко (95+)",
    labelEn: "Clean & complete",
    textUa: "Роботу виконано якісно: семантична розмітка, охайна адаптивна сітка та коректна інтерактивна логіка.",
    textEn: "Well executed: semantic markup, responsive layout, and clean interactive logic.",
    tone: "approved",
  },
  {
    id: "good-minor",
    labelUa: "Добре, дрібні правки",
    labelEn: "Good, minor notes",
    textUa: "Базові вимоги виконано у повному обсязі. Рекомендація: посилити контрастність станів фокусу та додати перевірку крайових значень.",
    textEn: "Core requirements met. Suggestion: refine focus contrast and add edge-case input checks.",
    tone: "approved",
  },
  {
    id: "a11y-mobile",
    labelUa: "Покращити адаптив / WCAG",
    labelEn: "Improve responsive / WCAG",
    textUa: "Логіка працює, проте варто доопрацювати адаптивність на ширині 375px і додати підписи aria-label для інтерактивних елементів.",
    textEn: "Logic works, but please refine the 375px mobile layout and add aria-label attributes.",
    tone: "approved",
  },
  {
    id: "needs-revision",
    labelUa: "Повернути на доопрацювання",
    labelEn: "Return for revision",
    textUa: "Роботу повернуто на доопрацювання: перевірте коректність обробників подій, структуру стилів і завершіть усі пункти завдання.",
    textEn: "Returned for revision: verify event handlers, CSS layout rules, and complete remaining requirements.",
    tone: "revision",
  },
];

export function evaluateSubmissionLocally(
  sub: SubmissionItem,
  lang: PortalLang = "ua"
): RubricEvaluation {
  const isEn = lang === "en";

  if (!sub.code) {
    const hasHttps = Boolean(sub.url && /^https?:\/\//i.test(sub.url));
    const isGitHost = Boolean(sub.url && /(github\.com|gitlab\.com|codepen\.io|replit\.com)/i.test(sub.url));
    const hasDetailedTitle = sub.topicTitle.trim().length >= 12;

    const c1 = hasHttps ? 21 : 14;
    const c2 = isGitHost ? 22 : hasHttps ? 18 : 12;
    const c3 = hasDetailedTitle ? 21 : 17;
    const c4 = hasHttps ? 21 : 15;
    const totalScore = c1 + c2 + c3 + c4;

    const criteria: RubricCriterion[] = [
      {
        name: isEn ? "Functionality & Repository Completeness" : "Функціональність та повнота репозиторію",
        score: c1,
        maxScore: 25,
        comment: hasHttps
          ? isEn
            ? "Valid external project link provided and ready for quick verification."
            : "Надано коректне зовнішнє посилання на проєкт, готове до перевірки."
          : isEn
            ? "Missing valid https:// link to the repository."
            : "Бракує коректного посилання https:// на репозиторій.",
      },
      {
        name: isEn ? "HTML Semantics & Accessibility (WCAG)" : "Семантика HTML та доступність (WCAG)",
        score: c2,
        maxScore: 25,
        comment: isGitHost
          ? isEn
            ? "Hosted on a standard code-sharing platform; verify semantic landmarks in index.html."
            : "Розміщено на профільній платформі коду; варто перевірити семантичні теги в index.html."
          : isEn
            ? "Verify structure and accessibility attributes in the submitted files."
            : "Перевірте структуру сторінки та атрибути доступності у файлах роботи.",
      },
      {
        name: isEn ? "Responsiveness & Visual Layout (CSS)" : "Адаптивність та візуальне оформлення (CSS)",
        score: c3,
        maxScore: 25,
        comment: isEn
          ? "Topic aligns with curriculum objectives; confirm mobile breakpoints before final sign-off."
          : "Тема відповідає програмі курсу; переконайтесь у коректності мобільних точок перелому.",
      },
      {
        name: isEn ? "Code Cleanliness & Documentation" : "Чистота коду та оформлення",
        score: c4,
        maxScore: 25,
        comment: isEn
          ? "Add a short README or commit notes describing implemented features."
          : "Додайте короткий опис README або коментарі до ключових модулів.",
      },
    ];

    return {
      criteria,
      totalScore,
      summary: isEn
        ? `Instant pre-evaluation prepared for link submission (${totalScore}/100). Review the repository and adjust criterion scores if needed.`
        : `Миттєва попередня оцінка за посиланням сформована (${totalScore}/100). За потреби скоригуйте бали за критеріями.`,
      strengths: isEn
        ? ["Clear submission title and timely hand-in", "Accessible external repository link"]
        : ["Чітка назва роботи та своєчасне подання", "Доступне посилання для перегляду проєкту"],
      improvements: isEn
        ? ["Confirm live deployment or screenshots in README"]
        : ["Додайте скріншот або коротку інструкцію запуску в README"],
    };
  }

  const html = sub.code.html || "";
  const css = sub.code.css || "";
  const js = sub.code.js || "";
  const combinedLen = html.trim().length + css.trim().length + js.trim().length;

  // 1. Functionality & Logic (0..25)
  const hasJsLogic = /addEventListener|function\s+|=>|querySelector|getElementById|const\s+|let\s+/i.test(js);
  const hasInteractiveHtml = /<(button|form|input|select|textarea|a)\b/i.test(html);
  const hasUnsafeEval = /\beval\s*\(/i.test(js);
  let funcScore = 13;
  if (hasInteractiveHtml) funcScore += 4;
  if (hasJsLogic) funcScore += 5;
  if (js.trim().length > 80) funcScore += 3;
  if (hasUnsafeEval) funcScore -= 4;
  funcScore = Math.max(8, Math.min(25, funcScore));

  // 2. HTML Semantics & Accessibility (0..25)
  const semanticMatches = html.match(/<(header|main|section|article|nav|footer|aside|figure)\b/gi) ?? [];
  const hasHeading = /<h[1-3]\b/i.test(html);
  const hasA11yAttrs = /aria-label|alt=|role=|<label\b/i.test(html);
  let semScore = 12;
  semScore += Math.min(6, semanticMatches.length * 2);
  if (hasHeading) semScore += 3;
  if (hasA11yAttrs) semScore += 4;
  semScore = Math.max(8, Math.min(25, semScore));

  // 3. CSS Responsiveness & Layout (0..25)
  const hasFlexOrGrid = /display\s*:\s*(flex|grid)/i.test(css);
  const hasResponsive = /@media|minmax\(|auto-fit|auto-fill|clamp\(/i.test(css);
  const hasDesignTokens = /--[a-z0-9-]+|border-radius|box-shadow|gap\s*:/i.test(css);
  let cssScore = 12;
  if (hasFlexOrGrid) cssScore += 5;
  if (hasResponsive) cssScore += 4;
  if (hasDesignTokens) cssScore += 4;
  if (css.trim().length < 40) cssScore = Math.min(cssScore, 14);
  cssScore = Math.max(8, Math.min(25, cssScore));

  // 4. Code Cleanliness & Structure (0..25)
  const inlineStylesCount = (html.match(/style\s*=/gi) ?? []).length;
  const hasMeaningfulSize = combinedLen >= 220;
  let cleanScore = 17;
  if (hasMeaningfulSize) cleanScore += 4;
  if (inlineStylesCount <= 1) cleanScore += 3;
  else cleanScore -= Math.min(5, inlineStylesCount);
  if (!/console\.log\(/i.test(js)) cleanScore += 1;
  cleanScore = Math.max(10, Math.min(25, cleanScore));

  const totalScore = Math.max(0, Math.min(100, funcScore + semScore + cssScore + cleanScore));

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (hasJsLogic) {
    strengths.push(
      isEn
        ? "Interactive JavaScript event handling and DOM manipulation present"
        : "Реалізовано інтерактивну логіку JavaScript та роботу з DOM"
    );
  } else {
    improvements.push(
      isEn
        ? "Add interactive event listeners in JavaScript"
        : "Додайте інтерактивні обробники подій у JavaScript"
    );
  }

  if (semanticMatches.length >= 2) {
    strengths.push(
      isEn
        ? "Good use of semantic HTML5 landmark elements"
        : "Добре використані семантичні елементи HTML5"
    );
  } else {
    improvements.push(
      isEn
        ? "Use semantic landmarks (<main>, <section>, <header>) instead of plain <div>"
        : "Використовуйте семантичні теги (<main>, <section>, <header>) замість зайвих <div>"
    );
  }

  if (hasFlexOrGrid) {
    strengths.push(
      isEn
        ? "Modern Flexbox/CSS Grid layout applied cleanly"
        : "Застосовано сучасну сітку Flexbox / CSS Grid"
    );
  } else {
    improvements.push(
      isEn
        ? "Use CSS Grid or Flexbox with responsive breakpoints"
        : "Використайте Flexbox або CSS Grid для гнучкого вирівнювання блоків"
    );
  }

  if (!hasA11yAttrs) {
    improvements.push(
      isEn
        ? "Add alt attributes and aria-label descriptions for accessibility"
        : "Додайте атрибути alt або aria-label для доступності інтерфейсу"
    );
  }

  const criteria: RubricCriterion[] = [
    {
      name: isEn ? "Functionality & JS Logic" : "Функціональність та логіка",
      score: funcScore,
      maxScore: 25,
      comment: hasJsLogic
        ? isEn
          ? "Event-driven logic and interactive controls detected."
          : "Виявлено коректну роботу з подіями та інтерактивними елементами."
        : isEn
          ? "Basic markup present; JS interactivity is minimal."
          : "Базова структура присутня; інтерактивність JS варто розширити.",
    },
    {
      name: isEn ? "HTML Semantics & WCAG" : "Семантика HTML та доступність (WCAG)",
      score: semScore,
      maxScore: 25,
      comment:
        semanticMatches.length >= 2 && hasA11yAttrs
          ? isEn
            ? "Semantic structure and accessibility attributes verified."
            : "Семантичні теги та атрибути доступності оформлено охайно."
          : isEn
            ? "Check heading hierarchy and ARIA/alt labels."
            : "Рекомендовано уточнити ієрархію заголовків та додати ARIA/alt підписи.",
    },
    {
      name: isEn ? "Responsiveness & CSS Styling" : "Адаптивність та візуальне оформлення (CSS)",
      score: cssScore,
      maxScore: 25,
      comment: hasResponsive
        ? isEn
          ? "Flex/Grid layout paired with responsive CSS rules."
          : "Поєднано Flexbox/Grid із правилами адаптивної верстки."
        : isEn
          ? "Flex/Grid layout detected; consider adding @media breakpoints."
          : "Оформлення присутнє; додайте @media-правила для вузьких екранів.",
    },
    {
      name: isEn ? "Code Cleanliness & Structure" : "Чистота коду та оформлення",
      score: cleanScore,
      maxScore: 25,
      comment:
        inlineStylesCount <= 1
          ? isEn
            ? "Styles and scripts are cleanly separated from HTML."
            : "Стилі та скрипти охайно відокремлені від HTML-розмітки."
          : isEn
            ? "Move inline style attributes into CSS rules."
            : "Перенесіть вбудовані атрибути style у файл CSS.",
    },
  ];

  return {
    criteria,
    totalScore,
    summary: isEn
      ? `Instant code audit completed (${totalScore}/100): evaluated HTML semantics, CSS layout, JS logic, and code quality.`
      : `Миттєвий автоаудит коду завершено (${totalScore}/100): перевірено семантику HTML, стилізацію CSS, логіку JS і чистоту структури.`,
    strengths: strengths.slice(0, 3),
    improvements: improvements.slice(0, 3),
  };
}

export function makeReportRegNumber(prefix: string, seed: string): string {
  const year = new Date().getFullYear();
  const cleanSeed = seed.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6) || "GEN";
  return `ЛНУП-${prefix}-${year}-${cleanSeed}`;
}
