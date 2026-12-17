import type {
  RubricCriterion,
  RubricEvaluation,
  StudyRecommendationItem,
  StudyRecommendationsPlan,
  TutorImageAttachment,
} from "../types";

export async function parseJsonResponse<T extends { error?: string }>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const raw = await res.text();
  let data: T | null = null;
  if (raw) {
    try {
      data = JSON.parse(raw) as T;
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    throw new Error(data?.error || fallbackError);
  }
  if (!data) {
    throw new Error(fallbackError);
  }
  return data;
}

const DEFAULT_CRITERIA_NAMES = [
  "Функціональність та логіка",
  "Семантика HTML та доступність (WCAG)",
  "Адаптивність та візуальне оформлення (CSS)",
  "Чистота коду та оформлення",
];

export function parseRubricEvaluation(rawText: string): RubricEvaluation {
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  const parsed = JSON.parse(cleaned) as Partial<RubricEvaluation>;

  const rawCriteria = Array.isArray(parsed.criteria) ? parsed.criteria : [];
  const criteria: RubricCriterion[] = (rawCriteria.length > 0 ? rawCriteria : DEFAULT_CRITERIA_NAMES.map((name) => ({ name, score: 20, maxScore: 25, comment: "" })))
    .slice(0, 6)
    .map((item, idx) => {
      const maxScore = Math.max(1, Math.min(100, Math.round(Number(item?.maxScore) || 25)));
      const score = Math.max(0, Math.min(maxScore, Math.round(Number(item?.score) || 0)));
      return {
        name: String(item?.name || DEFAULT_CRITERIA_NAMES[idx] || `Критерій ${idx + 1}`).trim(),
        score,
        maxScore,
        comment: String(item?.comment || "Відповідає базовим вимогам").trim(),
      };
    });

  const sumScore = criteria.reduce((acc, c) => acc + c.score, 0);
  const totalScore = Math.max(0, Math.min(100, sumScore));

  return {
    criteria,
    totalScore,
    summary: String(parsed.summary || "Робота оцінена за 4-критеріальною академічною рубрикою.").trim(),
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
      : [],
    improvements: Array.isArray(parsed.improvements)
      ? parsed.improvements.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
      : [],
  };
}

export function formatRubricSummaryForFeedback(ev: RubricEvaluation): string {
  const breakdown = ev.criteria.map((c) => `• ${c.name}: ${c.score}/${c.maxScore} — ${c.comment}`).join("\n");
  const hints = ev.improvements.length
    ? `\nРекомендації: ${ev.improvements.join("; ")}`
    : "";
  const full = `Оцінка за рубрикою: ${ev.totalScore}/100\n${ev.summary}\n${breakdown}${hints}`;
  return full.length > 1450 ? `${full.slice(0, 1445)}…` : full;
}

const VALID_PRIORITIES = new Set(["high", "medium", "low"]);
const VALID_TOOLS = new Set(["tutor", "sandbox", "tests", "flashcards", "materials"]);

export function parseStudyRecommendationsPlan(rawText: string): StudyRecommendationsPlan {
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  const parsed = JSON.parse(cleaned) as Partial<StudyRecommendationsPlan>;
  const rawItems = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];

  const recommendations: StudyRecommendationItem[] = rawItems.slice(0, 5).map((item, idx) => {
    const pr = String(item?.priority || "").toLowerCase();
    const tool = String(item?.recommendedTool || "").toLowerCase();
    return {
      topic: String(item?.topic || `Тема ${idx + 1}`).trim(),
      currentScore: String(item?.currentScore || "Потребує уваги").trim(),
      priority: VALID_PRIORITIES.has(pr) ? (pr as StudyRecommendationItem["priority"]) : "medium",
      reason: String(item?.reason || "Варто закріпити базові навички за темою.").trim(),
      actionSteps: Array.isArray(item?.actionSteps)
        ? item.actionSteps.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
        : ["Повторити опорний конспект", "Пройти самоперевірку"],
      recommendedTool: VALID_TOOLS.has(tool)
        ? (tool as StudyRecommendationItem["recommendedTool"])
        : "tutor",
    };
  });

  return {
    focusSummary: String(
      parsed.focusSummary ||
        "Персональний план сформовано на основі ваших поточних оцінок і прогалин."
    ).trim(),
    targetGain: String(parsed.targetGain || "+6–10 балів до середнього рейтингу").trim(),
    recommendations,
  };
}

export interface GeneratedTestPayload {
  title: string;
  duration: number;
  questions: Array<{
    q: string;
    opts: string[];
    correct: number;
    explanation?: string;
  }>;
}

export function parseGeneratedTest(rawText: string): GeneratedTestPayload {
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  const parsed = JSON.parse(cleaned) as Partial<GeneratedTestPayload>;
  const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
  if (!rawQuestions.length) {
    throw new Error("ШІ повернув порожній список запитань");
  }
  const questions = rawQuestions.slice(0, 15).map((item, idx) => {
    const rawOpts = Array.isArray(item?.opts) ? item.opts : [];
    const opts = [...rawOpts.slice(0, 4), "", "", "", ""].slice(0, 4).map((o, oIdx) => {
      const txt = String(o ?? "").trim();
      return txt || `Варіант ${oIdx + 1}`;
    });
    const correct =
      typeof item?.correct === "number" ? Math.max(0, Math.min(3, Math.round(item.correct))) : 0;
    const explanation =
      typeof item?.explanation === "string" && item.explanation.trim()
        ? item.explanation.trim()
        : undefined;
    return {
      q: String(item?.q || `Питання ${idx + 1}`).trim(),
      opts,
      correct,
      ...(explanation ? { explanation } : {}),
    };
  });

  return {
    title: String(parsed.title || "Тестова перевірка знань").trim(),
    duration:
      typeof parsed.duration === "number" && parsed.duration > 0
        ? Math.min(90, Math.max(5, Math.round(parsed.duration)))
        : Math.max(8, questions.length * 2),
    questions,
  };
}

export interface GeneratedFlashcardPayload {
  q: string;
  a: string;
  hint?: string;
}

export function parseGeneratedFlashcards(rawText: string): GeneratedFlashcardPayload[] {
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  const parsed = JSON.parse(cleaned) as {
    flashcards?: Array<{ q?: string; a?: string; hint?: string }>;
  };
  const items = Array.isArray(parsed.flashcards) ? parsed.flashcards : [];
  const valid = items
    .map((c) => ({
      q: String(c?.q || "").trim(),
      a: String(c?.a || "").trim(),
      hint: typeof c?.hint === "string" && c.hint.trim() ? c.hint.trim() : undefined,
    }))
    .filter((c) => c.q && c.a);
  if (!valid.length) {
    throw new Error("Не вдалося сформувати флеш-картки");
  }
  return valid;
}

export type LectureReflectionFramework = "3-2-1" | "muddiest_point" | "takeaway" | "application";

export interface GeneratedLecturePollItem {
  question: string;
  kind: "single_choice" | "understanding_scale";
  options: string[];
  insightNote: string;
}

export interface GeneratedLectureReflectionPrompt {
  prompt: string;
  framework: LectureReflectionFramework;
  placeholder: string;
}

export interface GeneratedLectureEngagementPayload {
  title: string;
  summary: string;
  polls: GeneratedLecturePollItem[];
  reflections: GeneratedLectureReflectionPrompt[];
}

const VALID_FRAMEWORKS = new Set<LectureReflectionFramework>([
  "3-2-1",
  "muddiest_point",
  "takeaway",
  "application",
]);

export function parseGeneratedLectureEngagement(
  rawText: string
): GeneratedLectureEngagementPayload {
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  const parsed = JSON.parse(cleaned) as Partial<GeneratedLectureEngagementPayload>;

  const rawPolls = Array.isArray(parsed.polls) ? parsed.polls : [];
  const polls: GeneratedLecturePollItem[] = rawPolls
    .slice(0, 6)
    .map((p, idx) => {
      const options = Array.isArray(p?.options)
        ? p.options.map((o) => String(o ?? "").trim()).filter(Boolean).slice(0, 6)
        : [];
      const normalizedOpts =
        options.length >= 2
          ? options
          : ["Так, усе зрозуміло", "Потрібен ще один приклад", "Варто розібрати повторно"];
      const kind: GeneratedLecturePollItem["kind"] =
        p?.kind === "understanding_scale" ? "understanding_scale" : "single_choice";
      return {
        question: String(p?.question || `Питання опитування ${idx + 1}`).trim(),
        kind,
        options: normalizedOpts,
        insightNote: String(
          p?.insightNote || "Допомагає виявити рівень засвоєння ключового поняття лекції."
        ).trim(),
      };
    })
    .filter((p) => p.question.length > 0);

  const rawReflections = Array.isArray(parsed.reflections) ? parsed.reflections : [];
  const reflections: GeneratedLectureReflectionPrompt[] = rawReflections
    .slice(0, 5)
    .map((r, idx) => {
      const fw = String(r?.framework || "").trim() as LectureReflectionFramework;
      return {
        prompt: String(
          r?.prompt || `Сформулюйте головний висновок за матеріалом лекції (${idx + 1}).`
        ).trim(),
        framework: VALID_FRAMEWORKS.has(fw) ? fw : "takeaway",
        placeholder: String(
          r?.placeholder || "Наприклад: Найкориснішим виявилось…"
        ).trim(),
      };
    })
    .filter((r) => r.prompt.length > 0);

  if (!polls.length && !reflections.length) {
    throw new Error("ШІ повернув порожній комплект опитування та рефлексій");
  }

  return {
    title: String(parsed.title || "Інтерактивне опитування та рефлексія за лекцією").trim(),
    summary: String(
      parsed.summary || "Оперативний зріз розуміння лекційного матеріалу та точок для обговорення."
    ).trim(),
    polls,
    reflections,
  };
}

export async function compressImageFile(
  file: Blob,
  fileName?: string
): Promise<TutorImageAttachment> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Оберіть файл зображення (PNG, JPEG або WEBP).");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Файл перевищує 15 МБ. Оберіть менше зображення.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Не вдалося прочитати зображення."));
      el.src = objectUrl;
    });

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Не вдалося підготувати зображення для аналізу.");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType = "image/jpeg";
    const previewUrl = canvas.toDataURL(mimeType, 0.84);
    const base64 = previewUrl.replace(/^data:image\/jpeg;base64,/, "");

    return {
      mimeType,
      data: base64,
      previewUrl,
      fileName: fileName || (file instanceof File ? file.name : "скріншот.jpg"),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressProfilePhoto(file: Blob): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Оберіть файл зображення (PNG, JPEG або WEBP).");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Файл перевищує 15 МБ. Оберіть менше зображення.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Не вдалося прочитати вибране фото."));
      el.src = objectUrl;
    });

    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Не вдалося обробити зображення у браузері.");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.82;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrl.length > 220_000 && quality > 0.5) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    if (dataUrl.length > 240_000) {
      throw new Error("Фото занадто деталізоване навіть після стиснення. Спробуйте інше зображення.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
