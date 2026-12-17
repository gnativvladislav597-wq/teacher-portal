import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

function renderInline(text: string, surface: "dark" | "light"): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((tok, idx) => {
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length >= 2) {
      return (
        <code
          key={idx}
          className={
            surface === "light"
              ? "px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-amber-300 font-mono text-[0.9em]"
              : "px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[0.9em]"
          }
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length >= 4) {
      return (
        <strong
          key={idx}
          className={
            surface === "light"
              ? "font-bold text-slate-900 dark:text-white"
              : "font-bold text-white"
          }
        >
          {tok.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{tok}</React.Fragment>;
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="my-2 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 text-slate-100">
      <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[10px] font-mono">
        <span className="uppercase tracking-wider text-amber-300 font-bold">{lang || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-slate-300 hover:text-white"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? "Скопійовано" : "Копіювати"}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs font-mono leading-relaxed custom-scrollbar">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function RichText({
  text,
  className = "",
  surface = "dark",
}: {
  text: string;
  className?: string;
  surface?: "dark" | "light";
}) {
  if (!text.trim()) return null;

  const segments = text.split(/(```[\s\S]*?```)/g);
  const headingClass =
    surface === "light"
      ? "font-display font-bold text-slate-900 dark:text-amber-300 pt-1"
      : "font-display font-bold text-amber-300 pt-1";
  const bulletClass = surface === "light" ? "text-blue-700 dark:text-amber-400" : "text-amber-400";
  const numClass = surface === "light" ? "text-blue-700 dark:text-cyan-300" : "text-cyan-300";

  return (
    <div className={`space-y-2 text-xs sm:text-sm leading-relaxed ${className}`}>
      {segments.map((seg, sIdx) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const inner = seg.slice(3, -3);
          const firstNl = inner.indexOf("\n");
          const lang = firstNl >= 0 ? inner.slice(0, firstNl).trim() : "";
          const code = (firstNl >= 0 ? inner.slice(firstNl + 1) : inner).trim();
          return <CodeBlock key={sIdx} lang={lang} code={code} />;
        }

        const lines = seg.split(/\r?\n/);
        return (
          <div key={sIdx} className="space-y-1.5">
            {lines.map((rawLine, lIdx) => {
              const line = rawLine.trimEnd();
              if (!line.trim()) return <div key={lIdx} className="h-1" />;

              if (line.startsWith("### ")) {
                return (
                  <h4 key={lIdx} className={`${headingClass} text-sm sm:text-base`}>
                    {renderInline(line.slice(4), surface)}
                  </h4>
                );
              }
              if (line.startsWith("## ") || line.startsWith("# ")) {
                const content = line.replace(/^#{1,3}\s+/, "");
                return (
                  <h3 key={lIdx} className={`${headingClass} text-base`}>
                    {renderInline(content, surface)}
                  </h3>
                );
              }
              if (/^[-*•]\s+/.test(line.trimStart())) {
                const content = line.trimStart().replace(/^[-*•]\s+/, "");
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-2">
                    <span className={`${bulletClass} font-bold mt-0.5`}>•</span>
                    <div className="flex-1">{renderInline(content, surface)}</div>
                  </div>
                );
              }
              if (/^\d+[.)]\s+/.test(line.trimStart())) {
                const match = line.trimStart().match(/^(\d+[.)])\s+(.*)$/);
                if (match) {
                  return (
                    <div key={lIdx} className="flex items-start gap-2 pl-2">
                      <span className={`${numClass} font-bold tabular-nums shrink-0`}>{match[1]}</span>
                      <div className="flex-1">{renderInline(match[2], surface)}</div>
                    </div>
                  );
                }
              }

              return <p key={lIdx}>{renderInline(line, surface)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
