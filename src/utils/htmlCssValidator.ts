import type { PortalLang } from "../types";

export type ValidationSeverity = "error" | "warning" | "pass";

export interface CodeValidationIssue {
  id: string;
  lang: "html" | "css";
  severity: ValidationSeverity;
  rule: string;
  message: string;
  line?: number;
}

export interface LabCriterionCheck {
  id: string;
  labelUa: string;
  labelEn: string;
  hintUa: string;
  hintEn: string;
  check: (ctx: {
    html: string;
    css: string;
    doc: Document;
    domMetrics?: DomLayoutMetrics;
  }) => boolean;
}

export interface DomLayoutMetrics {
  hasFlexContainer: boolean;
  hasGridContainer: boolean;
  gridColumnsCount: number;
  flexBetweenAndCentered: boolean;
  navLinkCount: number;
  semanticLandmarksCount: number;
  imagesWithoutAlt: number;
  inputsMissingLabel: number;
}

export interface LabCriterionResult {
  id: string;
  label: string;
  hint: string;
  passed: boolean;
}

export interface FullValidationReport {
  htmlIssues: CodeValidationIssue[];
  cssIssues: CodeValidationIssue[];
  criteriaResults: LabCriterionResult[];
  score: number;
  errorCount: number;
  warningCount: number;
  passedCriteriaCount: number;
  totalCriteriaCount: number;
}

const VOID_HTML_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const DEPRECATED_HTML_TAGS = new Set([
  "center",
  "font",
  "marquee",
  "blink",
  "strike",
  "big",
  "tt",
]);

function lineAtIndex(text: string, index: number): number {
  return text.slice(0, Math.max(0, index)).split("\n").length;
}

export function validateHtmlCode(
  rawHtml: string,
  lang: PortalLang
): { issues: CodeValidationIssue[]; doc: Document } {
  const isEn = lang === "en";
  const issues: CodeValidationIssue[] = [];
  const html = rawHtml ?? "";
  const stripped = html.replace(/<!--[\s\S]*?-->/g, (m) => " ".repeat(m.length));

  if (!html.trim()) {
    issues.push({
      id: "html-empty",
      lang: "html",
      severity: "error",
      rule: "HTML-001",
      message: isEn ? "HTML markup is empty." : "HTML-розмітка порожня.",
      line: 1,
    });
  }

  // 1. Tag stack nesting & unclosed tag check
  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^<>]*?)?\/?>/g;
  const stack: Array<{ tag: string; line: number }> = [];
  const deprecatedFound = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(stripped)) !== null) {
    const full = match[0];
    const tag = match[1].toLowerCase();
    const line = lineAtIndex(stripped, match.index);
    const isClosing = full.startsWith("</");
    const isSelfClosing = full.endsWith("/>") || VOID_HTML_TAGS.has(tag);

    if (DEPRECATED_HTML_TAGS.has(tag)) {
      deprecatedFound.add(tag);
    }

    if (isClosing) {
      if (VOID_HTML_TAGS.has(tag)) {
        issues.push({
          id: `html-void-close-${line}-${tag}`,
          lang: "html",
          severity: "warning",
          rule: "HTML-VOID",
          message: isEn
            ? `Void tag <${tag}> does not need a closing </${tag}> tag.`
            : `Одинарний тег <${tag}> не потребує закриваючого </${tag}>.`,
          line,
        });
        continue;
      }
      const last = stack[stack.length - 1];
      if (!last) {
        issues.push({
          id: `html-extra-close-${line}-${tag}`,
          lang: "html",
          severity: "error",
          rule: "HTML-NEST",
          message: isEn
            ? `Unexpected closing tag </${tag}> with no matching opening tag.`
            : `Зайвий закриваючий тег </${tag}> без відповідного відкриваючого тега.`,
          line,
        });
      } else if (last.tag !== tag) {
        const idxInStack = stack.map((s) => s.tag).lastIndexOf(tag);
        if (idxInStack === -1) {
          issues.push({
            id: `html-mismatch-${line}-${tag}`,
            lang: "html",
            severity: "error",
            rule: "HTML-NEST",
            message: isEn
              ? `Unexpected </${tag}>; expected </${last.tag}> first (opened on line ${last.line}).`
              : `Неочікуваний тег </${tag}>; спочатку потрібно закрити <${last.tag}> (рядок ${last.line}).`,
            line,
          });
        } else {
          const unclosed = stack.splice(idxInStack);
          for (let k = 1; k < unclosed.length; k++) {
            issues.push({
              id: `html-unclosed-inner-${unclosed[k].line}-${unclosed[k].tag}`,
              lang: "html",
              severity: "error",
              rule: "HTML-CLOSE",
              message: isEn
                ? `Unclosed tag <${unclosed[k].tag}> opened on line ${unclosed[k].line}.`
                : `Незакритий тег <${unclosed[k].tag}>, відкритий у рядку ${unclosed[k].line}.`,
              line: unclosed[k].line,
            });
          }
        }
      } else {
        stack.pop();
      }
    } else if (!isSelfClosing) {
      stack.push({ tag, line });
    }
  }

  stack.forEach((item) => {
    issues.push({
      id: `html-unclosed-${item.line}-${item.tag}`,
      lang: "html",
      severity: "error",
      rule: "HTML-CLOSE",
      message: isEn
        ? `Unclosed tag <${item.tag}> opened on line ${item.line}.`
        : `Тег <${item.tag}> (рядок ${item.line}) залишився незакритим.`,
      line: item.line,
    });
  });

  if (deprecatedFound.size > 0) {
    issues.push({
      id: "html-deprecated",
      lang: "html",
      severity: "error",
      rule: "HTML5-SEMANTIC",
      message: isEn
        ? `Deprecated HTML4 tag(s) found: ${Array.from(deprecatedFound).map((t) => `<${t}>`).join(", ")}. Replace with CSS/HTML5.`
        : `Виявлено застарілі теги HTML4: ${Array.from(deprecatedFound).map((t) => `<${t}>`).join(", ")}. Замініть їх на HTML5/CSS3.`,
    });
  }

  // Parse DOM safely for semantic & accessibility checks
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<body>${html}</body>`, "text/html");

  // 2. Duplicate ID check
  const idCounts = new Map<string, number>();
  doc.querySelectorAll("[id]").forEach((el) => {
    const idVal = el.getAttribute("id")?.trim();
    if (idVal) idCounts.set(idVal, (idCounts.get(idVal) ?? 0) + 1);
  });
  idCounts.forEach((count, idVal) => {
    if (count > 1) {
      issues.push({
        id: `html-dup-id-${idVal}`,
        lang: "html",
        severity: "error",
        rule: "HTML-ID",
        message: isEn
          ? `Duplicate id="${idVal}" appears ${count} times; IDs must be unique.`
          : `Дублікат id="${idVal}" (${count} рази); значення id має бути унікальним.`,
      });
    }
  });

  // 3. Images without alt
  const imgs = Array.from(doc.querySelectorAll("img"));
  const missingAlt = imgs.filter((img) => !img.hasAttribute("alt") || img.getAttribute("alt")?.trim() === "");
  if (missingAlt.length > 0) {
    issues.push({
      id: "html-img-alt",
      lang: "html",
      severity: "error",
      rule: "WCAG-ALT",
      message: isEn
        ? `${missingAlt.length} <img> element(s) missing a descriptive alt attribute.`
        : `У ${missingAlt.length} зображень <img> відсутній або порожній атрибут alt.`,
    });
  }

  // 4. Form inputs without accessible label
  const controls = Array.from(doc.querySelectorAll("input, select, textarea")).filter(
    (el) => (el as HTMLInputElement).type !== "hidden" && (el as HTMLInputElement).type !== "submit"
  );
  const unlabeled = controls.filter((el) => {
    const idVal = el.getAttribute("id");
    const hasForLabel = idVal ? Boolean(doc.querySelector(`label[for="${CSS.escape(idVal)}"]`)) : false;
    const insideLabel = Boolean(el.closest("label"));
    const hasAria = Boolean(el.getAttribute("aria-label")?.trim());
    return !hasForLabel && !insideLabel && !hasAria;
  });
  if (unlabeled.length > 0) {
    issues.push({
      id: "html-input-label",
      lang: "html",
      severity: "warning",
      rule: "WCAG-LABEL",
      message: isEn
        ? `${unlabeled.length} form field(s) lack an associated <label for="..."> or aria-label.`
        : `${unlabeled.length} полів форми не прив’язані до <label for="..."> або aria-label.`,
    });
  }

  // 5. Heading hierarchy
  const headings = Array.from(doc.querySelectorAll("h1, h2, h3, h4, h5, h6"));
  if (headings.length === 0 && html.trim().length > 0) {
    issues.push({
      id: "html-no-heading",
      lang: "html",
      severity: "warning",
      rule: "HTML5-HEADING",
      message: isEn
        ? "Add at least one heading (<h1> or <h2>) for clear document structure."
        : "Додайте заголовок (<h1> або <h2>) для чіткої ієрархії документа.",
    });
  } else {
    let prevLevel = 0;
    for (const h of headings) {
      const lvl = Number(h.tagName.slice(1));
      if (prevLevel > 0 && lvl - prevLevel > 1) {
        issues.push({
          id: "html-heading-skip",
          lang: "html",
          severity: "warning",
          rule: "WCAG-HEADING",
          message: isEn
            ? `Heading level skipped from <h${prevLevel}> to <h${lvl}>.`
            : `Пропущено рівень заголовка: перехід із <h${prevLevel}> одразу на <h${lvl}>.`,
        });
        break;
      }
      prevLevel = lvl;
    }
  }

  // 6. Positive summary check if zero errors
  if (issues.every((i) => i.severity !== "error") && html.trim().length > 0) {
    issues.unshift({
      id: "html-valid-syntax",
      lang: "html",
      severity: "pass",
      rule: "HTML5-OK",
      message: isEn
        ? "HTML5 tags are properly nested and balanced."
        : "Теги HTML5 коректно вкладені та збалансовані.",
    });
  }

  return { issues, doc };
}

export function validateCssCode(rawCss: string, lang: PortalLang): CodeValidationIssue[] {
  const isEn = lang === "en";
  const issues: CodeValidationIssue[] = [];
  const css = rawCss ?? "";

  if (!css.trim()) {
    issues.push({
      id: "css-empty",
      lang: "css",
      severity: "warning",
      rule: "CSS-001",
      message: isEn ? "CSS stylesheet is currently empty." : "Таблиця стилів CSS наразі порожня.",
      line: 1,
    });
    return issues;
  }

  // Check unclosed comments
  const openComments = (css.match(/\/\*/g) || []).length;
  const closeComments = (css.match(/\*\//g) || []).length;
  if (openComments > closeComments) {
    issues.push({
      id: "css-unclosed-comment",
      lang: "css",
      severity: "error",
      rule: "CSS-COMMENT",
      message: isEn
        ? "Unclosed CSS comment /* ... */ detected."
        : "Знайдено незакритий CSS-коментар /* ... */.",
    });
  }

  const cleanCss = css.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));

  // Brace balance check
  let depth = 0;
  let lastOpenLine = 1;
  for (let i = 0; i < cleanCss.length; i++) {
    const ch = cleanCss[i];
    if (ch === "{") {
      if (depth === 0) lastOpenLine = lineAtIndex(cleanCss, i);
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth < 0) {
        const line = lineAtIndex(cleanCss, i);
        issues.push({
          id: `css-extra-brace-${line}`,
          lang: "css",
          severity: "error",
          rule: "CSS-SYNTAX",
          message: isEn
            ? `Unexpected closing brace "}" on line ${line}.`
            : `Зайва закриваюча дужка "}" у рядку ${line}.`,
          line,
        });
        depth = 0;
      }
    }
  }
  if (depth > 0) {
    issues.push({
      id: "css-unclosed-brace",
      lang: "css",
      severity: "error",
      rule: "CSS-SYNTAX",
      message: isEn
        ? `Unclosed CSS block "{" starting near line ${lastOpenLine}.`
        : `Незакритий CSS-блок "{" (початок біля рядка ${lastOpenLine}).`,
      line: lastOpenLine,
    });
  }

  // Inspect declaration blocks (skip @media outer blocks by reading innermost { ... })
  const blockRegex = /([^{}]+)\{([^{}]*)\}/g;
  let bMatch: RegExpExecArray | null;
  let ruleCount = 0;
  while ((bMatch = blockRegex.exec(cleanCss)) !== null) {
    const selector = bMatch[1].trim();
    const body = bMatch[2].trim();
    const line = lineAtIndex(cleanCss, bMatch.index);

    if (!selector) {
      issues.push({
        id: `css-empty-sel-${line}`,
        lang: "css",
        severity: "error",
        rule: "CSS-SELECTOR",
        message: isEn
          ? `Missing selector before "{" on line ${line}.`
          : `Відсутній селектор перед "{" у рядку ${line}.`,
        line,
      });
      continue;
    }
    if (selector.startsWith("@")) continue;
    ruleCount += 1;

    if (!body) {
      issues.push({
        id: `css-empty-rule-${line}`,
        lang: "css",
        severity: "warning",
        rule: "CSS-EMPTY",
        message: isEn
          ? `Empty CSS rule "${selector}" on line ${line}.`
          : `Порожнє правило "${selector}" у рядку ${line}.`,
        line,
      });
      continue;
    }

    const decls = body.split(";").map((d) => d.trim()).filter(Boolean);
    decls.forEach((decl) => {
      const colonIdx = decl.indexOf(":");
      if (colonIdx === -1) {
        issues.push({
          id: `css-no-colon-${line}-${decl.slice(0, 12)}`,
          lang: "css",
          severity: "error",
          rule: "CSS-DECL",
          message: isEn
            ? `Invalid declaration "${decl}" in ${selector} (missing ":").`
            : `Некоректне оголошення "${decl}" у ${selector} (бракує ":").`,
          line,
        });
      } else {
        const prop = decl.slice(0, colonIdx).trim();
        const val = decl.slice(colonIdx + 1).trim();
        if (!prop || !val) {
          issues.push({
            id: `css-empty-val-${line}-${prop}`,
            lang: "css",
            severity: "error",
            rule: "CSS-VAL",
            message: isEn
              ? `Property "${prop || "?"}" has an empty value in ${selector}.`
              : `Властивість "${prop || "?"}" не має значення у ${selector}.`,
            line,
          });
        }
      }
    });
  }

  // Check box-sizing / modern layout / responsiveness best practices
  if (!/box-sizing\s*:\s*border-box/i.test(cleanCss)) {
    issues.push({
      id: "css-box-sizing",
      lang: "css",
      severity: "warning",
      rule: "CSS3-BOX",
      message: isEn
        ? "Tip: add `* { box-sizing: border-box; }` for predictable sizing."
        : "Порада: додайте `* { box-sizing: border-box; }` для передбачуваних розмірів блоків.",
    });
  }

  const importantCount = (cleanCss.match(/!important/gi) || []).length;
  if (importantCount > 2) {
    issues.push({
      id: "css-important-overuse",
      lang: "css",
      severity: "warning",
      rule: "CSS-SPECIFICITY",
      message: isEn
        ? `Avoid overusing !important (${importantCount} found); rely on clean selector specificity.`
        : `Надмірне використання !important (${importantCount} разів) ускладнює підтримку стилів.`,
    });
  }

  if (issues.every((i) => i.severity !== "error") && ruleCount > 0) {
    issues.unshift({
      id: "css-valid-syntax",
      lang: "css",
      severity: "pass",
      rule: "CSS3-OK",
      message: isEn
        ? `CSS3 syntax is valid (${ruleCount} rule block(s) parsed).`
        : `Синтаксис CSS3 коректний (перевірено блоків правил: ${ruleCount}).`,
    });
  }

  return issues;
}

export function runLabValidation(params: {
  html: string;
  css: string;
  criteria: LabCriterionCheck[];
  domMetrics?: DomLayoutMetrics;
  lang: PortalLang;
}): FullValidationReport {
  const { html, css, criteria, domMetrics, lang } = params;
  const { issues: htmlIssues, doc } = validateHtmlCode(html, lang);
  const cssIssues = validateCssCode(css, lang);

  const criteriaResults: LabCriterionResult[] = criteria.map((cr) => {
    let passed = false;
    try {
      passed = Boolean(cr.check({ html, css, doc, domMetrics }));
    } catch {
      passed = false;
    }
    return {
      id: cr.id,
      label: lang === "en" ? cr.labelEn : cr.labelUa,
      hint: lang === "en" ? cr.hintEn : cr.hintUa,
      passed,
    };
  });

  const errorCount =
    htmlIssues.filter((i) => i.severity === "error").length +
    cssIssues.filter((i) => i.severity === "error").length;
  const warningCount =
    htmlIssues.filter((i) => i.severity === "warning").length +
    cssIssues.filter((i) => i.severity === "warning").length;

  const passedCriteriaCount = criteriaResults.filter((c) => c.passed).length;
  const totalCriteriaCount = criteriaResults.length;

  // Deterministic 0-100 scoring: 70% lab criteria, 30% clean HTML/CSS syntax
  const criteriaRatio = totalCriteriaCount > 0 ? passedCriteriaCount / totalCriteriaCount : 1;
  const syntaxScore = Math.max(0, 30 - errorCount * 10 - warningCount * 3);
  const score = Math.max(0, Math.min(100, Math.round(criteriaRatio * 70 + syntaxScore)));

  return {
    htmlIssues,
    cssIssues,
    criteriaResults,
    score,
    errorCount,
    warningCount,
    passedCriteriaCount,
    totalCriteriaCount,
  };
}
