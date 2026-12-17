import React, { useMemo, useRef, useState } from "react";

export type CodeLanguage = "html" | "css" | "js";

interface Token {
  type:
    | "plain"
    | "comment"
    | "tag"
    | "attr"
    | "string"
    | "keyword"
    | "number"
    | "property"
    | "selector"
    | "function"
    | "punct";
  value: string;
}

const JS_KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "do",
  "switch",
  "case",
  "break",
  "continue",
  "default",
  "try",
  "catch",
  "finally",
  "throw",
  "new",
  "typeof",
  "instanceof",
  "in",
  "of",
  "true",
  "false",
  "null",
  "undefined",
  "async",
  "await",
  "class",
  "extends",
  "import",
  "export",
  "from",
  "this",
  "document",
  "window",
  "console",
  "Math",
  "Array",
  "Object",
  "JSON",
]);

function tokenizeHtml(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = code.length;

  while (i < len) {
    // HTML comment
    if (code.startsWith("<!--", i)) {
      const end = code.indexOf("-->", i + 4);
      const sliceEnd = end === -1 ? len : end + 3;
      tokens.push({ type: "comment", value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // Tag
    if (code[i] === "<") {
      const closeIdx = code.indexOf(">", i + 1);
      if (closeIdx === -1) {
        tokens.push({ type: "plain", value: code.slice(i) });
        break;
      }
      const tagRaw = code.slice(i, closeIdx + 1);
      // Parse inside tag
      let j = 0;
      const tLen = tagRaw.length;
      // Opening < or </
      if (tagRaw.startsWith("</")) {
        tokens.push({ type: "punct", value: "</" });
        j = 2;
      } else {
        tokens.push({ type: "punct", value: "<" });
        j = 1;
      }
      // Tag name
      const nameMatch = tagRaw.slice(j).match(/^[A-Za-z0-9:-]+/);
      if (nameMatch) {
        tokens.push({ type: "tag", value: nameMatch[0] });
        j += nameMatch[0].length;
      }
      // Rest of tag before >
      const bodyEnd = tagRaw.endsWith("/>") ? tLen - 2 : tLen - 1;
      while (j < bodyEnd) {
        const ch = tagRaw[j];
        if (/\s/.test(ch)) {
          let ws = j;
          while (ws < bodyEnd && /\s/.test(tagRaw[ws])) ws++;
          tokens.push({ type: "plain", value: tagRaw.slice(j, ws) });
          j = ws;
        } else if (ch === '"' || ch === "'") {
          let endQ = j + 1;
          while (endQ < bodyEnd && tagRaw[endQ] !== ch) endQ++;
          if (endQ < bodyEnd) endQ++;
          tokens.push({ type: "string", value: tagRaw.slice(j, endQ) });
          j = endQ;
        } else if (ch === "=") {
          tokens.push({ type: "punct", value: "=" });
          j++;
        } else {
          const attrMatch = tagRaw.slice(j, bodyEnd).match(/^[A-Za-z0-9_:@.-]+/);
          if (attrMatch) {
            tokens.push({ type: "attr", value: attrMatch[0] });
            j += attrMatch[0].length;
          } else {
            tokens.push({ type: "plain", value: ch });
            j++;
          }
        }
      }
      tokens.push({ type: "punct", value: tagRaw.slice(bodyEnd) });
      i = closeIdx + 1;
      continue;
    }

    // Plain text up to next <
    const nextTag = code.indexOf("<", i);
    const sliceEnd = nextTag === -1 ? len : nextTag;
    tokens.push({ type: "plain", value: code.slice(i, sliceEnd) });
    i = sliceEnd;
  }

  return tokens;
}

function tokenizeCss(code: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"])*"|'(?:\\.|[^'])*')|(@[a-zA-Z-]+)|([.#]?[a-zA-Z_-][a-zA-Z0-9_-]*(?=\s*\{))|([a-zA-Z-]+(?=\s*:))|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|fr|deg)?\b)|([{}:;,()])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "plain", value: code.slice(lastIndex, match.index) });
    }
    if (match[1]) tokens.push({ type: "comment", value: match[1] });
    else if (match[2]) tokens.push({ type: "string", value: match[2] });
    else if (match[3]) tokens.push({ type: "keyword", value: match[3] });
    else if (match[4]) tokens.push({ type: "selector", value: match[4] });
    else if (match[5]) tokens.push({ type: "property", value: match[5] });
    else if (match[6]) tokens.push({ type: "number", value: match[6] });
    else if (match[7]) tokens.push({ type: "punct", value: match[7] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < code.length) {
    tokens.push({ type: "plain", value: code.slice(lastIndex) });
  }
  return tokens;
}

function tokenizeJs(code: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`])*`|"(?:\\.|[^"])*"|'(?:\\.|[^'])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][A-Za-z0-9_$]*\b(?=\s*\())|(\b[A-Za-z_$][A-Za-z0-9_$]*\b)|([{}()[\];.,:+-/*=<>!&|?]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "plain", value: code.slice(lastIndex, match.index) });
    }
    if (match[1]) {
      tokens.push({ type: "comment", value: match[1] });
    } else if (match[2]) {
      tokens.push({ type: "string", value: match[2] });
    } else if (match[3]) {
      tokens.push({ type: "number", value: match[3] });
    } else if (match[4]) {
      tokens.push({
        type: JS_KEYWORDS.has(match[4]) ? "keyword" : "function",
        value: match[4],
      });
    } else if (match[5]) {
      tokens.push({
        type: JS_KEYWORDS.has(match[5]) ? "keyword" : "plain",
        value: match[5],
      });
    } else if (match[6]) {
      tokens.push({ type: "punct", value: match[6] });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < code.length) {
    tokens.push({ type: "plain", value: code.slice(lastIndex) });
  }
  return tokens;
}

const TOKEN_CLASSES: Record<Token["type"], string> = {
  plain: "text-slate-800 dark:text-slate-100",
  comment: "text-slate-400 dark:text-slate-500 italic",
  tag: "text-blue-700 dark:text-sky-400 font-semibold",
  attr: "text-amber-700 dark:text-amber-300",
  string: "text-emerald-700 dark:text-emerald-300",
  keyword: "text-violet-700 dark:text-purple-400 font-semibold",
  number: "text-orange-700 dark:text-orange-300",
  property: "text-sky-700 dark:text-cyan-300",
  selector: "text-indigo-700 dark:text-indigo-300 font-semibold",
  function: "text-blue-700 dark:text-sky-300",
  punct: "text-slate-500 dark:text-slate-400",
};

interface CodeEditorPaneProps {
  language: CodeLanguage;
  value: string;
  onChange: (next: string) => void;
  onRunShortcut: () => void;
  ariaLabel: string;
  minHeightClass?: string;
  showLineNumbers?: boolean;
}

export const CodeEditorPane: React.FC<CodeEditorPaneProps> = ({
  language,
  value,
  onChange,
  onRunShortcut,
  ariaLabel,
  minHeightClass = "min-h-[420px]",
  showLineNumbers = true,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [cursorInfo, setCursorInfo] = useState({ line: 1, col: 1 });

  const tokens = useMemo(() => {
    if (language === "html") return tokenizeHtml(value);
    if (language === "css") return tokenizeCss(value);
    return tokenizeJs(value);
  }, [language, value]);

  const lineCount = useMemo(() => Math.max(1, value.split("\n").length), [value]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursor = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart ?? 0;
    const before = ta.value.slice(0, pos);
    const lines = before.split("\n");
    setCursorInfo({
      line: lines.length,
      col: (lines[lines.length - 1]?.length ?? 0) + 1,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRunShortcut();
      return;
    }

    const ta = e.currentTarget;
    if (e.key === "Tab") {
      e.preventDefault();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      if (e.shiftKey) {
        // Outdent current line
        const lineStart = value.lastIndexOf("\n", start - 1) + 1;
        if (value.slice(lineStart, lineStart + 2) === "  ") {
          const nextVal = value.slice(0, lineStart) + value.slice(lineStart + 2);
          onChange(nextVal);
          requestAnimationFrame(() => {
            ta.selectionStart = Math.max(lineStart, start - 2);
            ta.selectionEnd = Math.max(lineStart, end - 2);
          });
        }
      } else {
        const nextVal = value.slice(0, start) + "  " + value.slice(end);
        onChange(nextVal);
        requestAnimationFrame(() => {
          ta.selectionStart = ta.selectionEnd = start + 2;
        });
      }
      return;
    }

    if (e.key === "Enter") {
      const start = ta.selectionStart;
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const indentMatch = currentLine.match(/^\s+/);
      if (indentMatch) {
        e.preventDefault();
        const insert = "\n" + indentMatch[0];
        const nextVal = value.slice(0, start) + insert + value.slice(ta.selectionEnd);
        onChange(nextVal);
        requestAnimationFrame(() => {
          ta.selectionStart = ta.selectionEnd = start + insert.length;
        });
      }
    }
  };

  return (
    <div
      data-no-i18n="true"
      className={`relative flex flex-1 bg-[#fdfcfa] dark:bg-slate-950 overflow-hidden ${minHeightClass}`}
    >
      {showLineNumbers && (
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-11 shrink-0 py-3.5 pr-2.5 pl-1 bg-stone-100/80 dark:bg-slate-900/70 border-r border-stone-200 dark:border-slate-800 text-right font-mono text-[12px] leading-6 text-slate-400 dark:text-slate-600 select-none overflow-hidden tabular-nums"
        >
          {Array.from({ length: lineCount }, (_, idx) => {
            const lineNum = idx + 1;
            const active = lineNum === cursorInfo.line;
            return (
              <div
                key={lineNum}
                className={active ? "text-blue-700 dark:text-sky-400 font-bold" : undefined}
              >
                {lineNum}
              </div>
            );
          })}
        </div>
      )}

      <div className="relative flex-1 overflow-hidden">
        {/* Highlighted code backdrop */}
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 p-3.5 font-mono text-[13px] leading-6 whitespace-pre overflow-hidden"
          style={{ tabSize: 2 }}
        >
          {tokens.map((tok, idx) => (
            <span key={idx} className={TOKEN_CLASSES[tok.type]}>
              {tok.value}
            </span>
          ))}
          {value.endsWith("\n") ? "\n " : ""}
        </pre>

        {/* Transparent interactive textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            requestAnimationFrame(updateCursor);
          }}
          onScroll={syncScroll}
          onClick={updateCursor}
          onKeyUp={updateCursor}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap="off"
          aria-label={ariaLabel}
          style={{ tabSize: 2 }}
          className="relative z-10 w-full h-full p-3.5 bg-transparent text-transparent caret-blue-700 dark:caret-amber-300 font-mono text-[13px] leading-6 whitespace-pre resize-none focus:outline-none overflow-auto custom-scrollbar selection:bg-blue-200/50 dark:selection:bg-blue-500/30"
        />

        {/* Subtle line/col readout */}
        <div className="pointer-events-none absolute bottom-1.5 right-2.5 z-20 px-2 py-0.5 rounded bg-stone-100/90 dark:bg-slate-900/90 border border-stone-200 dark:border-slate-800 font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
          Ln {cursorInfo.line}, Col {cursorInfo.col}
        </div>
      </div>
    </div>
  );
};
