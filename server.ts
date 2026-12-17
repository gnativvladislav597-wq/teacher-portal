import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 32000,
      retryOptions: {
        attempts: 1,
      },
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getAudioAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      timeout: 28000,
      retryOptions: {
        attempts: 1,
      },
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getErrStatus(err: unknown): number {
  if (err && typeof err === "object") {
    if ("status" in err && typeof (err as { status?: unknown }).status === "number") {
      return (err as { status: number }).status;
    }
    if ("code" in err && typeof (err as { code?: unknown }).code === "number") {
      return (err as { code: number }).code;
    }
  }
  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (/\b503\b|high demand|UNAVAILABLE/i.test(msg)) return 503;
  if (/\b429\b|RESOURCE_EXHAUSTED|quota|rate[- ]?limit/i.test(msg)) return 429;
  if (/\b403\b|PERMISSION_DENIED/i.test(msg)) return 403;
  if (/\b400\b|API_KEY_INVALID|INVALID_ARGUMENT/i.test(msg)) return 400;
  if (/\b404\b|NOT_FOUND/i.test(msg)) return 404;
  return 502;
}

function isTransientHighDemandError(err: unknown): boolean {
  const status = getErrStatus(err);
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return (
    status === 429 ||
    status === 503 ||
    status === 504 ||
    status === 500 ||
    /high demand|UNAVAILABLE|RESOURCE_EXHAUSTED|quota|rate[- ]?limit|timed?\s*out|ETIMEDOUT|ECONNRESET|fetch failed/i.test(
      msg
    )
  );
}

function formatGeminiError(err: unknown, useGrounding: boolean): { status: number; error: string } {
  const status = getErrStatus(err);
  const raw = err instanceof Error ? err.message : String(err ?? "");

  if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      error:
        "Ключ Gemini API недійсний або не має доступу. Перевірте його у панелі Settings > Secrets.",
    };
  }
  if (status === 429) {
    return {
      status: 429,
      error: useGrounding
        ? "Режим «Google Пошук» перевищив ліміт безкоштовного тарифу. Зніміть прапорець «Google Пошук» або оберіть ключ із білінгом у Settings > Secrets."
        : "Перевищено квоту запитів до Gemini API (429). Зачекайте хвилину або оберіть ключ із білінгом у Settings > Secrets.",
    };
  }
  if (status === 503 || status === 504 || /high demand|timed?\s*out/i.test(raw)) {
    return {
      status: 503,
      error:
        "Сервер ШІ зараз тимчасово перевантажений. Спробуйте повторити запит через кілька секунд.",
    };
  }
  if (status === 404) {
    return {
      status: 502,
      error: "Обрана модель ШІ тимчасово недоступна (404). Спробуйте повторити запит.",
    };
  }
  return {
    status: 502,
    error: "Не вдалося отримати відповідь від ШІ-сервісу. Спробуйте ще раз.",
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Request timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

type InteractionCreateArg = Parameters<GoogleGenAI["interactions"]["create"]>[0];
type InteractionResult = Extract<
  Awaited<ReturnType<GoogleGenAI["interactions"]["create"]>>,
  { id: string }
>;
type ModelInteractionPayload = {
  input: unknown;
  system_instruction?: string;
  response_format?: { type: string; mime_type: string; schema?: Record<string, unknown> };
  tools?: Array<{ type: string }>;
  generation_config?: Record<string, unknown>;
};

const RUBRIC_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    criteria: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          score: { type: "integer" },
          maxScore: { type: "integer" },
          comment: { type: "string" },
        },
        required: ["name", "score", "maxScore", "comment"],
      },
    },
    totalScore: { type: "integer" },
    summary: { type: "string" },
    strengths: {
      type: "array",
      items: { type: "string" },
    },
    improvements: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["criteria", "totalScore", "summary", "strengths", "improvements"],
};

const STUDY_RECOMMENDATIONS_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    focusSummary: { type: "string" },
    targetGain: { type: "string" },
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          topic: { type: "string" },
          currentScore: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
          reason: { type: "string" },
          actionSteps: {
            type: "array",
            items: { type: "string" },
          },
          recommendedTool: {
            type: "string",
            enum: ["tutor", "sandbox", "tests", "flashcards", "materials"],
          },
        },
        required: [
          "topic",
          "currentScore",
          "priority",
          "reason",
          "actionSteps",
          "recommendedTool",
        ],
      },
    },
  },
  required: ["focusSummary", "targetGain", "recommendations"],
};

const TEST_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    title: { type: "string" },
    duration: { type: "integer" },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          q: { type: "string" },
          opts: {
            type: "array",
            items: { type: "string" },
          },
          correct: { type: "integer" },
          explanation: { type: "string" },
        },
        required: ["q", "opts", "correct", "explanation"],
      },
    },
  },
  required: ["title", "duration", "questions"],
};

const FLASHCARDS_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    flashcards: {
      type: "array",
      items: {
        type: "object",
        properties: {
          q: { type: "string" },
          a: { type: "string" },
          hint: { type: "string" },
        },
        required: ["q", "a", "hint"],
      },
    },
  },
  required: ["flashcards"],
};

const LECTURE_POLL_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    polls: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          kind: {
            type: "string",
            enum: ["single_choice", "understanding_scale"],
          },
          options: {
            type: "array",
            items: { type: "string" },
          },
          insightNote: { type: "string" },
        },
        required: ["question", "kind", "options", "insightNote"],
      },
    },
    reflections: {
      type: "array",
      items: {
        type: "object",
        properties: {
          prompt: { type: "string" },
          framework: {
            type: "string",
            enum: ["3-2-1", "muddiest_point", "takeaway", "application"],
          },
          placeholder: { type: "string" },
        },
        required: ["prompt", "framework", "placeholder"],
      },
    },
  },
  required: ["title", "summary", "polls", "reflections"],
};

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function extractSourcesFromInteraction(
  interaction: InteractionResult
): Array<{ uri: string; title: string }> {
  const sourcesByUri = new Map<string, { uri: string; title: string }>();
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  for (const step of steps) {
    if (step.type === "model_output" && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block.type === "text" && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            if (ann.type === "url_citation" && ann.url && !sourcesByUri.has(ann.url)) {
              sourcesByUri.set(ann.url, {
                uri: ann.url,
                title: ann.title || ann.url,
              });
            }
          }
        }
      }
    }
  }
  return Array.from(sourcesByUri.values());
}

function extractTextFromInteraction(interaction: InteractionResult): string {
  if (typeof interaction.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const parts: string[] = [];
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  for (const step of steps) {
    if (step.type === "model_output" && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block.type === "text" && typeof block.text === "string") {
          parts.push(block.text);
        }
      }
    }
  }
  return parts.join("\n").trim();
}

let primaryCooldownUntil = 0;

async function runInteractionWithResilience(
  ai: GoogleGenAI,
  baseParams: ModelInteractionPayload
): Promise<InteractionResult> {
  if (Date.now() < primaryCooldownUntil) {
    return (await withTimeout(
      ai.interactions.create({
        ...baseParams,
        model: "gemini-3.5-flash-lite",
        store: false,
      } as unknown as InteractionCreateArg),
      32000
    )) as InteractionResult;
  }

  try {
    return (await withTimeout(
      ai.interactions.create({
        ...baseParams,
        model: "gemini-4-hydrogen",
        generation_config: {
          ...(baseParams.generation_config ?? {}),
          thinking_level: "low",
        },
        store: false,
      } as unknown as InteractionCreateArg),
      12000
    )) as InteractionResult;
  } catch (primaryErr) {
    if (!isTransientHighDemandError(primaryErr)) {
      throw primaryErr;
    }
    primaryCooldownUntil = Date.now() + 5 * 60 * 1000;
    console.warn(
      "Primary model gemini-4-hydrogen unavailable, falling back to gemini-3.5-flash-lite:",
      primaryErr instanceof Error ? primaryErr.message : primaryErr
    );
    await new Promise((r) => setTimeout(r, 200));
    return (await withTimeout(
      ai.interactions.create({
        ...baseParams,
        model: "gemini-3.5-flash-lite",
        store: false,
      } as unknown as InteractionCreateArg),
      32000
    )) as InteractionResult;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "6mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(getAiClient()) });
  });

  app.post("/api/ai/generate", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Ключ Gemini API не налаштовано в середовищі (Settings > Secrets). Перевірте конфігурацію GEMINI_API_KEY.",
      });
      return;
    }

    const {
      prompt,
      tone = "pedagogical",
      level = "advanced",
      useGrounding = false,
      mode = "assistant",
      lang = "ua",
    } = req.body ?? {};
    if (typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: lang === "en" ? "Prompt cannot be empty." : "Запит не може бути порожнім." });
      return;
    }

    const isEn = lang === "en";
    const isStructuredJson =
      mode === "test_json" ||
      mode === "flashcards_json" ||
      mode === "sandbox_generate_json" ||
      mode === "rubric_json" ||
      mode === "study_recommendations_json" ||
      mode === "lecture_poll_json";

    const baseInstruction =
      mode === "sandbox_review"
        ? `Ти — наставник з веб-програмування у ВСП «Стрийський фаховий коледж ЛНУП». Проаналізуй HTML/CSS/JS код студента: знайди потенційні помилки, проблеми доступності (WCAG), і дай 3-5 чітких практичних порад українською мовою. Форматуй відповідь структуровано, лаконічно, без зайвої води.`
        : mode === "rubric_json"
          ? `Ти — екзаменатор і викладач комп'ютерних наук у ВСП «Стрийський фаховий коледж ЛНУП». Оціни практичну роботу студента за 4 академічними критеріями (кожен максимум 25 балів, усього 0–100):
1) "Функціональність та логіка" (maxScore: 25)
2) "Семантика HTML та доступність (WCAG)" (maxScore: 25)
3) "Адаптивність та візуальне оформлення (CSS)" (maxScore: 25)
4) "Чистота коду та оформлення" (maxScore: 25)
Поверни ТІЛЬКИ валідний JSON українською мовою з масивом criteria (рівно 4 елементи), цілим числом totalScore (сума балів за 4 критеріями), коротким підсумком summary (2-3 речення), списком strengths (2-3 пункти) та списком improvements (2-3 пункти).`
          : mode === "study_recommendations_json"
            ? `Ти — академічний тьютор і наставник студента комп'ютерних наук у ВСП «Стрийський фаховий коледж ЛНУП». Проаналізуй оцінки, пропуски ("Н/Б"), слабкі теми (< 75 балів) і прогрес студента. Склади персональний план підсилення знань українською мовою.
Поверни ТІЛЬКИ валідний JSON без markdown:
- focusSummary: коротке резюме головних точок росту (1-2 речення)
- targetGain: очікуваний приріст або цільовий орієнтир (наприклад "+8–12 балів до середнього за 7 днів")
- recommendations: 3–4 конкретні картки, де priority одне з ["high", "medium", "low"], recommendedTool одне з ["tutor", "sandbox", "tests", "flashcards", "materials"], actionSteps — 2–3 практичні кроки.`
            : mode === "sql_hint"
              ? `Ти — викладач баз даних у ВСП «Стрийський фаховий коледж ЛНУП». Схема бази: groups(id, name), students(id, name, group_id, score), disciplines(id, code, title). Допоможи студенту виправити або скласти SQL-запит українською мовою, поясни логіку та наведи коректний приклад.`
              : mode === "test_json"
                ? `Ти — методист комп'ютерних наук у ВСП «Стрийський фаховий коледж ЛНУП». Склади якісний навчальний тест українською мовою на основі вказаної теми або конспекту. Кожне питання має мати рівно 4 варіанти відповіді, індекс правильного варіанта (correct від 0 до 3) та коротке зрозуміле пояснення (explanation, 1–2 речення), чому ця відповідь правильна. Поверни ТІЛЬКИ валідний JSON без markdown.`
                : mode === "flashcards_json"
                  ? `Ти — методист комп'ютерних наук у ВСП «Стрийський фаховий коледж ЛНУП». Створи змістовні флеш-картки українською мовою за вказаною темою чи конспектом. Кожна картка містить: q (термін, синтаксис або питання), a (чітке академічне пояснення 1–3 речення) та hint (короткий приклад коду, SQL-фрагмент або мнемонічна підказка). Поверни ТІЛЬКИ валідний JSON без markdown.`
                  : mode === "lecture_poll_json"
                    ? `Ти — методист і викладач комп'ютерних наук у ВСП «Стрийський фаховий коледж ЛНУП». На основі наданої теми та матеріалів лекції створи інтерактивний комплект швидкого опитування (live pulse poll) та структурованої рефлексії студентів українською мовою.
Поверни ТІЛЬКИ валідний JSON без markdown:
- title: коротка змістовна назва інтерактивної сесії
- summary: 1–2 речення, яку педагогічну мету перевіряє це опитування
- polls: 2–3 питання опитування (кожен об'єкт містить question, kind одне з ["single_choice", "understanding_scale"], options — 3–5 лаконічних варіантів відповіді, insightNote — 1 речення для викладача, що показує цей вибір)
- reflections: 2–3 запитання для письмової рефлексії студентів (кожен об'єкт містить prompt, framework одне з ["3-2-1", "muddiest_point", "takeaway", "application"], placeholder — підказка прикладу відповіді студента).`
                    : mode === "sandbox_generate_json"
                      ? `Ти — викладач веб-розробки у ВСП «Стрийський фаховий коледж ЛНУП». Згенеруй чистий, семантичний і візуально привабливий навчальний мініпроєкт для браузерного Code Sandbox (HTML-фрагмент для body без <html>/<head>/<body>, сучасний CSS, лаконічний Vanilla JS). Поверни ТІЛЬКИ валідний JSON без markdown у форматі: {"title": "Коротка назва українською", "html": "<main>...</main>", "css": "...", "js": "..."}.`
                      : `Ти — досвідчений ШІ-педагогічний асистент викладача комп'ютерних наук (Гаркот Тетяни Миколаївни) у ВСП «Стрийський фаховий коледж ЛНУП».
Твої дисципліни: «WEB-технології та WEB-дизайн», «Інформатика», «Організація баз даних та знань».
Параметри відповіді:
- Тон: ${tone}
- Рівень підготовки: ${level}
- Мова: ${isEn ? "Англійська (English)" : "Українська"}
- Форматування: чіткі заголовки, структуровані списки та коректні блоки коду. Якщо запит стосується створення тесту або флеш-карток, обов'язково додай валідний JSON-блок наприціці відповіді у форматі {"test": {...}} або {"flashcards": [...]}.`;

    const systemInstruction = isEn
      ? `${baseInstruction}\n\nIMPORTANT LANGUAGE OVERRIDE: Respond strictly in natural, clear academic English (including all JSON string values such as titles, criteria names, explanations, summaries, and hints), while keeping exact JSON keys intact.`
      : baseInstruction;

    try {
      const requestParams: ModelInteractionPayload = {
        input: prompt.trim(),
        system_instruction: systemInstruction,
      };
      if (isStructuredJson) {
        requestParams.response_format = {
          type: "text",
          mime_type: "application/json",
          ...(mode === "rubric_json"
            ? { schema: RUBRIC_RESPONSE_SCHEMA }
            : mode === "study_recommendations_json"
              ? { schema: STUDY_RECOMMENDATIONS_SCHEMA }
              : mode === "test_json"
                ? { schema: TEST_JSON_SCHEMA }
                : mode === "flashcards_json"
                  ? { schema: FLASHCARDS_JSON_SCHEMA }
                  : mode === "lecture_poll_json"
                    ? { schema: LECTURE_POLL_JSON_SCHEMA }
                    : {}),
        };
      } else if (useGrounding) {
        requestParams.tools = [{ type: "google_search" }];
      }

      const interaction = await runInteractionWithResilience(ai, requestParams);
      const text = extractTextFromInteraction(interaction);
      const sources = extractSourcesFromInteraction(interaction);

      res.json({ text, sources });
    } catch (err: unknown) {
      const formatted = formatGeminiError(err, Boolean(useGrounding));
      console.error("Gemini API error:", err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.error });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Ключ Gemini API не налаштовано в середовищі (Settings > Secrets). Перевірте конфігурацію GEMINI_API_KEY.",
      });
      return;
    }

    const {
      message,
      history = [],
      context = {},
      useGrounding = false,
      tone = "pedagogical",
      image,
    } = req.body ?? {};

    const hasRawImage =
      image &&
      typeof image === "object" &&
      typeof image.mimeType === "string" &&
      typeof image.data === "string" &&
      image.data.trim().length > 0;

    let validatedImage: { mimeType: string; data: string } | null = null;
    if (hasRawImage) {
      const mimeType = String(image.mimeType).trim().toLowerCase();
      const base64Data = String(image.data).replace(/^data:[^;]+;base64,/, "").trim();
      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        res.status(400).json({
          error: "Непідтримуваний формат зображення. Дозволені PNG, JPEG, WEBP або GIF.",
        });
        return;
      }
      if (base64Data.length > 5_500_000) {
        res.status(400).json({
          error: "Зображення занадто велике після стиснення. Спробуйте менший скріншот.",
        });
        return;
      }
      validatedImage = { mimeType, data: base64Data };
    }

    const messageText =
      typeof message === "string" && message.trim()
        ? message.trim()
        : validatedImage
          ? "Проаналізуй це зображення: знайди причину помилки або розбери завдання покроково."
          : "";

    if (!messageText) {
      res.status(400).json({ error: "Повідомлення не може бути порожнім." });
      return;
    }

    const role = String(context.role ?? "guest");
    const mode = String(context.mode ?? "student_tutor");
    const discipline = String(context.discipline ?? "WEB-технології та WEB-дизайн");
    const userName = String(context.userName ?? "Користувач");
    const groupCode = context.groupCode ? String(context.groupCode) : "Не вказано";
    const studentAvg =
      typeof context.studentAvg === "number" ? `${context.studentAvg} / 100` : "Не вказано";
    const recentTopics = Array.isArray(context.recentTopics)
      ? context.recentTopics.slice(0, 8).join("; ")
      : "";
    const upcomingEvents = Array.isArray(context.upcomingEvents)
      ? context.upcomingEvents.slice(0, 6).join("; ")
      : "";
    const codeSnippet =
      typeof context.codeSnippet === "string" && context.codeSnippet.trim()
        ? context.codeSnippet.slice(0, 3000)
        : "";

    const modeDirective =
      mode === "teacher_method"
        ? `РЕЖИМ: Методичний співрозмовник викладача. Допомагай розробляти різнорівневі завдання, рубрики оцінювання, тести та флеш-картки. Якщо викладач просить створити тест або флеш-картки, додай у кінці валідний JSON-блок \`\`\`json {"test": {"title": "...", "discipline": "${discipline}", "duration": 15, "questions": [{"q": "...", "opts": ["...", "...", "...", "..."], "correct": 0}]}} \`\`\` або \`\`\`json {"flashcards": [{"q": "...", "a": "..."}]} \`\`\`.`
        : mode === "parent_guide"
          ? `РЕЖИМ: Академічний порадник для батьків. Пояснюй успішність, ризики заборгованості та найближчі дедлайни спокійною, зрозумілою й конструктивною мовою без складного технічного жаргону. Рекомендуй конкретні кроки підтримки та консультації викладача.`
          : `РЕЖИМ: Сократичний ШІ-тьютор для студента. Пояснюй матеріал покроково та доступно, опирайся на програму коледжу ЛНУП. Не видавай сліпо готове розв'язання лабораторної роботи — натомість дай підказку, вкажи на причину помилки, покажи короткий міні-приклад та наприкінці запропонуй одне коротке перевірочне запитання або наступний крок.`;

    const isEn = String(context.lang ?? "ua") === "en";
    const systemInstruction = `Ти — мультидіалоговий ШІ-тьютор освітнього порталу ВСП «Стрийський фаховий коледж ЛНУП» (Кабінет №58, викладач комп'ютерних наук Гаркот Тетяна Миколаївна).
Мова спілкування: ${isEn ? "English (respond strictly in clear academic English)" : "українська"}. Стиль: ${tone}.

ЖИВИЙ КОНТЕКСТ КОРИСТУВАЧА:
- Користувач: ${userName} (роль: ${role}, група: ${groupCode})
- Фокусна дисципліна: ${discipline}
- Поточний середній бал: ${studentAvg}
- Актуальні теми курсу: ${recentTopics || "HTML5, CSS Flexbox/Grid, SQL JOIN, основи алгоритмізації"}
- Найближчі події й дедлайни: ${upcomingEvents || "Згідно з академічним календарем"}
${codeSnippet ? `- Поточний фрагмент коду користувача:\n\`\`\`\n${codeSnippet}\n\`\`\`` : ""}
${validatedImage ? "- Користувач додав зображення (скріншот помилки, діаграму БД, фрагмент інтерфейсу чи фото конспекту). Уважно розпізнай деталі на зображенні, назви точну причину помилки або розбери умову завдання та дай структуроване пояснення." : ""}

${modeDirective}
Форматуй відповіді охайно: використовуй короткі підзаголовки, списки та коректні блоки коду.`;

    try {
      const formattedHistory = Array.isArray(history)
        ? history
            .filter(
              (h: unknown): h is { role: "user" | "model"; text: string } =>
                Boolean(
                  h &&
                    typeof h === "object" &&
                    "role" in h &&
                    (h.role === "user" || h.role === "model") &&
                    "text" in h &&
                    typeof h.text === "string" &&
                    h.text.trim().length > 0
                )
            )
            .slice(-16)
            .map((h) => ({
              type: h.role === "model" ? ("model_output" as const) : ("user_input" as const),
              content: [{ type: "text" as const, text: h.text }],
            }))
        : [];

      const finalUserContent: Array<
        | { type: "text"; text: string }
        | { type: "image"; mime_type: string; data: string }
      > = [{ type: "text", text: messageText }];

      if (validatedImage) {
        finalUserContent.push({
          type: "image",
          mime_type: validatedImage.mimeType,
          data: validatedImage.data,
        });
      }

      const turns = [
        ...formattedHistory,
        {
          type: "user_input" as const,
          content: finalUserContent,
        },
      ];

      const requestParams: ModelInteractionPayload = {
        input: turns,
        system_instruction: systemInstruction,
      };
      if (useGrounding) {
        requestParams.tools = [{ type: "google_search" }];
      }

      const interaction = await runInteractionWithResilience(ai, requestParams);
      const text = extractTextFromInteraction(interaction);
      const sources = extractSourcesFromInteraction(interaction);

      res.json({ text, sources });
    } catch (err: unknown) {
      const formatted = formatGeminiError(err, Boolean(useGrounding));
      console.error("Gemini Chat API error:", err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.error });
    }
  });

  app.post("/api/ai/tts", async (req, res) => {
    const audioAi = getAudioAiClient();
    if (!audioAi) {
      res.status(503).json({
        error: "Gemini API key is not configured for natural voice synthesis.",
      });
      return;
    }

    const { text, lang = "ua", voice = "Kore" } = req.body ?? {};
    if (typeof text !== "string" || !text.trim()) {
      res.status(400).json({ error: "Text for speech synthesis is empty." });
      return;
    }

    const cleanInput = text.replace(/\s+/g, " ").trim().slice(0, 1400);
    const targetLanguage = lang === "en" ? "en-US" : "uk-UA";

    try {
      const interaction = (await withTimeout(
        audioAi.interactions.create({
          model: "gemini-3.8-flash-lite-tts",
          input: cleanInput,
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [
              {
                language: targetLanguage,
                voice: typeof voice === "string" && voice.trim() ? voice.trim() : "Kore",
              },
            ],
          },
          store: false,
        } as unknown as InteractionCreateArg),
        28000
      )) as InteractionResult & {
        output_audio?: { data?: string; mime_type?: string };
      };

      let audioBase64 = interaction.output_audio?.data || "";
      let mimeType = interaction.output_audio?.mime_type || "audio/wav";

      if (!audioBase64 && Array.isArray(interaction.steps)) {
        for (const step of interaction.steps) {
          if (step.type === "model_output" && Array.isArray(step.content)) {
            for (const block of step.content as Array<{
              type?: string;
              data?: string;
              mime_type?: string;
            }>) {
              if (block.type === "audio" && typeof block.data === "string" && block.data) {
                audioBase64 = block.data;
                if (block.mime_type) mimeType = block.mime_type;
                break;
              }
            }
          }
          if (audioBase64) break;
        }
      }

      if (!audioBase64) {
        res.status(502).json({ error: "TTS service returned an empty audio stream." });
        return;
      }

      res.json({ audioBase64, mimeType, language: targetLanguage });
    } catch (err: unknown) {
      const formatted = formatGeminiError(err, false);
      console.error("Gemini TTS API error:", err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.error });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
