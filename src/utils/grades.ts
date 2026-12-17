import type { GradeScale, GradeValue, StudentRecord, TopicItem } from "../types";

export const FIVE_SCALE = [
  { g: 5, min: 90, eq: 95, label: "відмінно" },
  { g: 4, min: 74, eq: 82, label: "добре" },
  { g: 3, min: 60, eq: 67, label: "задовільно" },
  { g: 2, min: 0, eq: 45, label: "незадовільно" },
] as const;

export function getFiveRow(score: number) {
  return FIVE_SCALE.find((r) => score >= r.min) ?? FIVE_SCALE[FIVE_SCALE.length - 1];
}

export function toFiveScale(score: number): number {
  return getFiveRow(score).g;
}

export function formatScoreValue(val: GradeValue | undefined, scale: GradeScale): string {
  if (val === undefined) return "—";
  if (val === "Н/Б") return "Н/Б";
  return scale === "5" ? String(toFiveScale(val)) : String(val);
}

export function parseGradeInput(
  raw: string,
  scale: GradeScale
): { value?: GradeValue; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: "Введіть значення оцінки або Н/Б" };
  }
  if (/^н\/?б$/i.test(trimmed)) {
    return { value: "Н/Б" };
  }
  if (!/^\d+([.,]\d+)?$/.test(trimmed)) {
    return {
      error: scale === "5" ? "Введіть оцінку 2–5 або Н/Б" : "Введіть бал 0–100 або Н/Б",
    };
  }
  const num = Math.round(parseFloat(trimmed.replace(",", ".")));
  if (scale === "5") {
    const row = FIVE_SCALE.find((r) => r.g === num);
    return row
      ? { value: row.eq }
      : { error: "Оцінка за 5-бальною шкалою — від 2 до 5" };
  }
  return num >= 0 && num <= 100
    ? { value: num }
    : { error: "Бал має бути від 0 до 100" };
}

export function getScoreTone(val: GradeValue | undefined): string {
  if (val === undefined) return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
  if (val === "Н/Б") return "bg-slate-900 text-amber-300 dark:bg-slate-950 dark:text-amber-300";
  if (val >= 90) return "bg-emerald-600 text-white";
  if (val >= 75) return "bg-blue-600 text-white";
  if (val >= 60) return "bg-amber-600 text-white";
  return "bg-rose-600 text-white";
}

export function getEctsGrade(score: number): {
  letter: string;
  label: string;
  fullText: string;
} {
  if (score >= 90) return { letter: "A", label: "Відмінно", fullText: "A (Відмінно)" };
  if (score >= 82) return { letter: "B", label: "Дуже добре", fullText: "B (Дуже добре)" };
  if (score >= 74) return { letter: "C", label: "Добре", fullText: "C (Добре)" };
  if (score >= 64) return { letter: "D", label: "Задовільно", fullText: "D (Задовільно)" };
  if (score >= 60) return { letter: "E", label: "Достатньо", fullText: "E (Достатньо)" };
  return { letter: "FX", label: "Неатестовано", fullText: "FX (Неатестовано)" };
}

export function computeStudentAverage(
  student: StudentRecord,
  topicIds?: string[]
): { avg: number; count: number } {
  let sum = 0;
  let count = 0;
  const entries = topicIds
    ? topicIds.map((id) => student.scores[id])
    : Object.values(student.scores);

  for (const sc of entries) {
    if (typeof sc === "number") {
      sum += sc;
      count++;
    }
  }
  return { avg: count > 0 ? Math.round(sum / count) : 0, count };
}

export function downloadCsvFile(filename: string, csvContent: string) {
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportJournalCsv(
  groupCode: string,
  subject: string,
  students: StudentRecord[],
  topics: TopicItem[]
) {
  const headers = [
    "№",
    "ПІБ",
    "Залікова книжка",
    ...topics.map((t) => `"${t.title.replace(/"/g, '""')}"`),
    "Підсумок (100)",
    "Оцінка (5-бальна)",
  ].join(",");

  const rows = students.map((st, idx) => {
    const { avg, count } = computeStudentAverage(
      st,
      topics.map((t) => t.id)
    );
    const cells = topics.map((t) => {
      const val = st.scores[t.id];
      return val !== undefined ? String(val) : "—";
    });
    return [
      idx + 1,
      `"${st.name.replace(/"/g, '""')}"`,
      `"${st.book}"`,
      ...cells,
      count > 0 ? avg : "—",
      count > 0 ? toFiveScale(avg) : "—",
    ].join(",");
  });

  const safeSubject = subject.replace(/[^\p{L}\p{N}]+/gu, "_");
  downloadCsvFile(
    `journal_${groupCode}_${safeSubject}_${new Date().toISOString().slice(0, 10)}.csv`,
    `${headers}\n${rows.join("\n")}\n`
  );
}
