import React from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import type { RubricEvaluation } from "../types";
import { getEctsGrade } from "../utils/grades";

interface RubricMatrixCardProps {
  evaluation: RubricEvaluation;
  editable?: boolean;
  onChangeScore?: (index: number, nextScore: number) => void;
  onApplyToReview?: (totalScore: number) => void;
  title?: string;
}

export function RubricMatrixCard({
  evaluation,
  editable = false,
  onChangeScore,
  onApplyToReview,
  title,
}: RubricMatrixCardProps) {
  const { state } = usePortal();
  const isEn = state.lang === "en";
  const resolvedTitle = title || (isEn ? "Academic Grading Rubric" : "Академічна рубрика оцінювання");
  const ects = getEctsGrade(evaluation.totalScore);

  return (
    <div className="border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-2xl p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
          <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {resolvedTitle}
          </h4>
        </div>

        <div className="flex items-center gap-3 tabular-nums">
          <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
            {evaluation.totalScore} / 100
          </span>
          <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
            ECTS {ects.letter} · {ects.label}
          </span>
        </div>
      </div>

      {/* 4 Criteria Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {evaluation.criteria.map((c, idx) => {
          const pct = c.maxScore > 0 ? Math.round((c.score / c.maxScore) * 100) : 0;
          return (
            <div
              key={`${c.name}-${idx}`}
              className="p-3.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/60 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-slate-900 dark:text-white leading-snug">
                  {c.name}
                </div>
                {editable && onChangeScore ? (
                  <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums">
                    <input
                      type="number"
                      min={0}
                      max={c.maxScore}
                      value={c.score}
                      aria-label={isEn ? `Score for ${c.name}` : `Бал за критерієм ${c.name}`}
                      onChange={(e) => {
                        const raw = parseInt(e.target.value, 10);
                        const clamped = Number.isNaN(raw)
                          ? 0
                          : Math.max(0, Math.min(c.maxScore, raw));
                        onChangeScore(idx, clamped);
                      }}
                      className="w-14 px-2 py-1 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-bold text-slate-900 dark:text-white"
                    />
                    <span className="text-slate-500">/{c.maxScore}</span>
                  </div>
                ) : (
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400 shrink-0 tabular-nums">
                    {c.score}/{c.maxScore}
                  </span>
                )}
              </div>

              <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-700 dark:bg-blue-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                />
              </div>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{c.comment}</p>
            </div>
          );
        })}
      </div>

      {/* Summary + Strengths / Improvements */}
      <div className="space-y-2.5 pt-1">
        <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{evaluation.summary}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {evaluation.strengths.length > 0 && (
            <div className="p-3 rounded-xl border border-stone-200 dark:border-slate-800 bg-emerald-50/40 dark:bg-emerald-950/20">
              <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-1.5">
                {isEn ? "Strengths" : "Сильні сторони"}
              </div>
              <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pl-4">
                {evaluation.strengths.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {evaluation.improvements.length > 0 && (
            <div className="p-3 rounded-xl border border-stone-200 dark:border-slate-800 bg-amber-50/40 dark:bg-amber-950/20">
              <div className="font-bold text-amber-900 dark:text-amber-300 mb-1.5">
                {isEn ? "Areas to Improve" : "Що варто покращити"}
              </div>
              <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pl-4">
                {evaluation.improvements.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {editable && onApplyToReview && (
        <div className="flex justify-end pt-2 border-t border-stone-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onApplyToReview(evaluation.totalScore)}
            className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {isEn
                ? `Apply score (${evaluation.totalScore}) & review to form`
                : `Застосувати бал (${evaluation.totalScore}) та рецензію до форми`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
