import type { PortalLang } from "../types";
import type { CodeLanguage } from "../components/CodeEditorPane";

export interface AuditCheckItem {
  id: string;
  category: string;
  status: "pass" | "warn" | "fail";
  title: string;
  detail: string;
}

export interface SandboxTestCase {
  id: string;
  name: string;
  expression: string;
}

export interface SandboxTestResult {
  id: string;
  name: string;
  passed: boolean;
  durationMs: number;
  actual?: string;
  error?: string;
}

export function formatCodeSnippet(language: CodeLanguage, raw: string): string {
  const code = raw.replace(/\r\n/g, "\n").trim();
  if (!code) return "";

  if (language === "css") {
    const formatted = code
      .replace(/\s*\{\s*/g, " {\n  ")
      .replace(/\s*;\s*/g, ";\n  ")
      .replace(/\s*\}\s*/g, "\n}\n\n")
      .replace(/  \n\}/g, "\n}")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    return formatted;
  }

  if (language === "html") {
    const lines = code
      .replace(/>\s*</g, ">\n<")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    let indent = 0;
    const voidTags = /^<(meta|link|img|input|br|hr|source|area|base|col|embed|param|track|wbr)\b/i;
    return lines
      .map((line) => {
        if (/^<\//.test(line)) {
          indent = Math.max(0, indent - 1);
        }
        const out = `${"  ".repeat(indent)}${line}`;
        if (
          /^<[a-zA-Z]/.test(line) &&
          !/^<\//.test(line) &&
          !/\/>$/.test(line) &&
          !voidTags.test(line) &&
          !line.includes("</")
        ) {
          indent += 1;
        }
        return out;
      })
      .join("\n");
  }

  // JS clean indentation
  const lines = code.split("\n").map((l) => l.trim());
  let indent = 0;
  return lines
    .map((line) => {
      if (!line) return "";
      if (/^[}\])]/.test(line)) {
        indent = Math.max(0, indent - 1);
      }
      const out = `${"  ".repeat(indent)}${line}`;
      const opens = (line.match(/[{([]/g) || []).length;
      const closes = (line.match(/[})\]]/g) || []).length;
      if (opens > closes && !/^[}\])]/.test(line)) {
        indent += opens - closes;
      } else if (opens > closes) {
        indent += opens - closes;
      }
      return out;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

export function runStaticQualityAudit(params: {
  html: string;
  css: string;
  js: string;
  runtimeErrors: number;
  lang: PortalLang;
}): AuditCheckItem[] {
  const { html, css, js, runtimeErrors, lang } = params;
  const isEn = lang === "en";
  const checks: AuditCheckItem[] = [];

  // 1. Semantic HTML5 Landmarks & Headings
  const semanticMatches = html.match(/<(header|main|section|article|nav|aside|footer)\b/gi) ?? [];
  const headingMatches = html.match(/<h[1-6]\b/gi) ?? [];
  const deprecatedMatches = html.match(/<(center|font|marquee|blink)\b/gi) ?? [];
  if (deprecatedMatches.length > 0) {
    checks.push({
      id: "html-semantics",
      category: "HTML5",
      status: "fail",
      title: isEn ? "Semantic HTML5 Structure" : "Семантична розмітка HTML5",
      detail: isEn
        ? `Found deprecated tags (${deprecatedMatches.join(", ")}). Replace with modern HTML5 elements.`
        : `Знайдено застарілі теги (${deprecatedMatches.join(", ")}). Замініть їх на сучасні теги HTML5.`,
    });
  } else if (semanticMatches.length >= 1 && headingMatches.length >= 1) {
    checks.push({
      id: "html-semantics",
      category: "HTML5",
      status: "pass",
      title: isEn ? "Semantic HTML5 Structure" : "Семантична розмітка HTML5",
      detail: isEn
        ? `Detected ${semanticMatches.length} semantic tag(s) and ${headingMatches.length} heading(s).`
        : `Виявлено семантичних тегів: ${semanticMatches.length}, заголовків: ${headingMatches.length}.`,
    });
  } else {
    checks.push({
      id: "html-semantics",
      category: "HTML5",
      status: "warn",
      title: isEn ? "Semantic HTML5 Structure" : "Семантична розмітка HTML5",
      detail: isEn
        ? "Add semantic landmarks (<main>, <section>, <header>) and a clear heading (<h1>–<h2>)."
        : "Додайте семантичні контейнери (<main>, <section>, <header>) та ієрархію заголовків (<h1>–<h2>).",
    });
  }

  // 2. Accessibility (WCAG 2.1)
  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const imgsMissingAlt = imgs.filter((tag) => !/\balt\s*=/i.test(tag));
  const inputs = html.match(/<(input|select|textarea)\b[^>]*>/gi) ?? [];
  const hasLabel = /<label\b/i.test(html) || /\baria-label\s*=/i.test(html);
  if (imgsMissingAlt.length > 0) {
    checks.push({
      id: "a11y-checks",
      category: "WCAG",
      status: "fail",
      title: isEn ? "Accessibility (Alt & Labels)" : "Доступність (WCAG 2.1)",
      detail: isEn
        ? `${imgsMissingAlt.length} <img> tag(s) missing alt attributes.`
        : `У ${imgsMissingAlt.length} тега(х) <img> відсутній атрибут alt.`,
    });
  } else if (inputs.length > 0 && !hasLabel) {
    checks.push({
      id: "a11y-checks",
      category: "WCAG",
      status: "warn",
      title: isEn ? "Accessibility (Alt & Labels)" : "Доступність (WCAG 2.1)",
      detail: isEn
        ? "Form inputs detected without explicit <label> or aria-label."
        : "Поля форми не мають явного <label> або aria-label для скрінрідерів.",
    });
  } else {
    checks.push({
      id: "a11y-checks",
      category: "WCAG",
      status: "pass",
      title: isEn ? "Accessibility (Alt & Labels)" : "Доступність (WCAG 2.1)",
      detail: isEn
        ? "Images and form controls follow accessible labeling standards."
        : "Зображення та елементи керування відповідають базовим вимогам доступності.",
    });
  }

  // 3. Responsive CSS Architecture
  const hasModernLayout = /display\s*:\s*(flex|grid)/i.test(css);
  const hasRelativeOrMedia = /(@media|\b(rem|em|vh|vw|%|fr)\b|clamp\(|minmax\()/i.test(css);
  if (hasModernLayout && hasRelativeOrMedia) {
    checks.push({
      id: "css-responsive",
      category: "CSS3",
      status: "pass",
      title: isEn ? "Modern Layout & Responsiveness" : "Адаптивна сітка CSS3",
      detail: isEn
        ? "Uses Flexbox/Grid combined with fluid units or media queries."
        : "Використано Flexbox/Grid у поєднанні з гнучкими одиницями або @media-запитами.",
    });
  } else if (css.trim().length > 0) {
    checks.push({
      id: "css-responsive",
      category: "CSS3",
      status: "warn",
      title: isEn ? "Modern Layout & Responsiveness" : "Адаптивна сітка CSS3",
      detail: isEn
        ? "Consider using display: flex/grid and relative units (rem, %, fr) for responsiveness."
        : "Рекомендуємо додати display: flex/grid і відносні одиниці (rem, %, fr) для адаптивності.",
    });
  } else {
    checks.push({
      id: "css-responsive",
      category: "CSS3",
      status: "warn",
      title: isEn ? "Modern Layout & Responsiveness" : "Адаптивна сітка CSS3",
      detail: isEn ? "No CSS rules defined yet." : "Стилі CSS ще не додані.",
    });
  }

  // 4. JavaScript Execution & Modern Syntax
  const usesLegacyVar = /\bvar\s+[a-zA-Z_$]/.test(js);
  if (runtimeErrors > 0) {
    checks.push({
      id: "js-runtime",
      category: "JS",
      status: "fail",
      title: isEn ? "Runtime Stability" : "Стабільність виконання JS",
      detail: isEn
        ? `${runtimeErrors} runtime error(s) captured in console. Inspect logs below.`
        : `Зафіксовано помилок виконання: ${runtimeErrors}. Перевірте консоль нижче.`,
    });
  } else if (usesLegacyVar) {
    checks.push({
      id: "js-runtime",
      category: "JS",
      status: "warn",
      title: isEn ? "Runtime Stability" : "Стабільність виконання JS",
      detail: isEn
        ? "Zero runtime errors, but legacy 'var' keyword found — prefer 'const' or 'let'."
        : "Помилок виконання немає, проте краще замінити 'var' на 'const' або 'let'.",
    });
  } else {
    checks.push({
      id: "js-runtime",
      category: "JS",
      status: "pass",
      title: isEn ? "Runtime Stability" : "Стабільність виконання JS",
      detail: isEn
        ? "Executed cleanly with zero uncaught errors."
        : "Код виконано чисто без жодної помилки в консолі.",
    });
  }

  return checks;
}

export function getPresetTestCases(tpl: string, lang: PortalLang): SandboxTestCase[] {
  const isEn = lang === "en";
  const base: SandboxTestCase[] = [
    {
      id: "tc-nonempty",
      name: isEn ? "Body renders visible elements" : "Body містить відрендерені елементи",
      expression: "document.body && document.body.children.length > 0",
    },
    {
      id: "tc-layout",
      name: isEn ? "Uses Flex or Grid container" : "Використано Flex або Grid контейнер",
      expression:
        "Array.from(document.querySelectorAll('*')).some(el => ['flex','inline-flex','grid','inline-grid'].includes(getComputedStyle(el).display))",
    },
    {
      id: "tc-images-alt",
      name: isEn ? "All images include alt text" : "Усі зображення мають атрибут alt",
      expression: "document.querySelectorAll('img:not([alt])').length === 0",
    },
  ];

  if (tpl === "form") {
    base.push({
      id: "tc-form",
      name: isEn ? "Form & submit button exist" : "Наявна форма та кнопка відправки",
      expression:
        "Boolean(document.querySelector('form') && document.querySelector('button[type=\"submit\"], input[type=\"submit\"]'))",
    });
  } else if (tpl === "grid") {
    base.push({
      id: "tc-grid-cols",
      name: isEn ? "Grid template columns defined" : "Задано колонкову сітку CSS Grid",
      expression:
        "Array.from(document.querySelectorAll('*')).some(el => getComputedStyle(el).display.includes('grid') && getComputedStyle(el).gridTemplateColumns !== 'none')",
    });
  }

  return base;
}
