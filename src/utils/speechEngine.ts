import type { PortalLang } from "../types";

export interface SpeechVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  isNatural: boolean;
  isTargetLang: boolean;
  score: number;
  qualityLabel: string;
}

export interface ProsodicPhrase {
  text: string;
  kind: "question" | "exclaim" | "clause" | "sentence" | "end";
  pauseFactor: number;
}

const NATURAL_NAME_RE =
  /natural|neural|online|google|ostap|polina|lesya|maksym|anna|natasha|aria|jenny|guy|enhanced|premium|siri/i;
const ROBOTIC_NAME_RE = /espeak|festival|mbrola|compact/i;

export function scoreSpeechVoice(voice: SpeechSynthesisVoice, targetLang: PortalLang): number {
  const vLang = (voice.lang || "").toLowerCase();
  const vName = voice.name || "";
  const isUk = vLang.startsWith("uk");
  const isEn = vLang.startsWith("en");

  let score = 0;
  if (targetLang === "ua" && isUk) score += 1000;
  else if (targetLang === "en" && isEn) score += 1000;
  else if (isUk) score += 300;
  else if (isEn) score += 100;

  if (NATURAL_NAME_RE.test(vName)) score += 220;
  if (!voice.localService) score += 110;
  if (/microsoft/i.test(vName) && /online|natural/i.test(vName)) score += 140;
  if (/google/i.test(vName)) score += 120;
  if (ROBOTIC_NAME_RE.test(vName)) score -= 300;
  if (voice.default) score += 20;

  return score;
}

export function listRankedSpeechVoices(targetLang: PortalLang): SpeechVoiceOption[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const raw = window.speechSynthesis.getVoices();
  if (!raw || raw.length === 0) return [];

  return raw
    .map((v) => {
      const vLang = (v.lang || "").toLowerCase();
      const isNatural = NATURAL_NAME_RE.test(v.name) || !v.localService;
      const isTargetLang =
        targetLang === "ua" ? vLang.startsWith("uk") : vLang.startsWith("en");
      const score = scoreSpeechVoice(v, targetLang);
      const qualityLabel = isNatural
        ? targetLang === "en"
          ? "Natural"
          : "Природний"
        : targetLang === "en"
          ? "Standard"
          : "Системний";
      return {
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        isNatural,
        isTargetLang,
        score,
        qualityLabel,
      };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

export function pickBestBrowserVoice(
  targetLang: PortalLang,
  preferredVoiceUri?: string
): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const raw = window.speechSynthesis.getVoices();
  if (!raw || raw.length === 0) return null;

  if (preferredVoiceUri && preferredVoiceUri !== "auto" && preferredVoiceUri !== "gemini-ai") {
    const exact = raw.find((v) => v.voiceURI === preferredVoiceUri);
    if (exact) return exact;
  }

  const targetPrefix = targetLang === "en" ? "en" : "uk";
  const matching = raw
    .filter((v) => (v.lang || "").toLowerCase().startsWith(targetPrefix))
    .sort((a, b) => scoreSpeechVoice(b, targetLang) - scoreSpeechVoice(a, targetLang));

  return matching[0] ?? null;
}

export function prepareTextForSpeech(rawText: string, lang: PortalLang): string {
  let clean = rawText
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*#_~>|]/g, " ")
    .replace(/[•·→←↑↓]/g, ", ")
    .replace(/\s*\/\s*/g, ", ");

  if (lang === "ua") {
    clean = clean
      .replace(/\bН\/Б\b/g, "не атестовано")
      .replace(/\bПП\b/g, "поважна причина")
      .replace(/\bЛР\b/g, "лабораторна робота")
      .replace(/\bМКР\b/g, "модульна контрольна робота")
      .replace(/\bПЗ\b/g, "програмне забезпечення")
      .replace(/(\d+)\s*б\./g, "$1 балів")
      .replace(/(\d+)\s*%/g, "$1 відсотків")
      .replace(/№\s*(\d+)/g, "номер $1");
  } else {
    clean = clean
      .replace(/\bН\/Б\b/g, "not graded")
      .replace(/(\d+)\s*pts/gi, "$1 points")
      .replace(/#\s*(\d+)/g, "number $1");
  }

  return clean
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 1)
    .map((line) => (/[.!?…:;]$/.test(line) ? line : `${line}.`))
    .join(" ")
    .slice(0, 3600);
}

export function segmentProsodicPhrases(text: string, maxClauseLen = 185): ProsodicPhrase[] {
  const sentences = text.match(/[^.!?…]+[.!?…]+(\s|$)|[^.!?…]+$/g) ?? [text];
  const phrases: ProsodicPhrase[] = [];

  for (let sIdx = 0; sIdx < sentences.length; sIdx++) {
    const rawSentence = sentences[sIdx].trim();
    if (!rawSentence) continue;

    const isLastSentence = sIdx === sentences.length - 1;
    const endsQuestion = /\?$/.test(rawSentence);
    const endsExclaim = /!$/.test(rawSentence);

    // Split long sentences at natural clause boundaries (, ; : —) for human breathing & intonation
    if (rawSentence.length > maxClauseLen) {
      const parts = rawSentence
        .split(/(?<=[,;:\u2014-])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);

      let buf = "";
      for (let pIdx = 0; pIdx < parts.length; pIdx++) {
        const part = parts[pIdx];
        if (buf && (buf + " " + part).length > maxClauseLen) {
          phrases.push({
            text: buf,
            kind: "clause",
            pauseFactor: /[:;—]$/.test(buf) ? 0.65 : 0.42,
          });
          buf = part;
        } else {
          buf = buf ? `${buf} ${part}` : part;
        }
      }
      if (buf) {
        phrases.push({
          text: buf,
          kind: endsQuestion
            ? "question"
            : endsExclaim
              ? "exclaim"
              : isLastSentence
                ? "end"
                : "sentence",
          pauseFactor: 1,
        });
      }
    } else {
      phrases.push({
        text: rawSentence,
        kind: endsQuestion
          ? "question"
          : endsExclaim
            ? "exclaim"
            : isLastSentence
              ? "end"
              : "sentence",
        pauseFactor: 1,
      });
    }
  }

  return phrases;
}

export function computeProsodicTuning(
  phrase: ProsodicPhrase,
  baseRate: number,
  basePitch: number
): { rate: number; pitch: number } {
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  let pitchOffset = 0;
  let rateFactor = 1;

  switch (phrase.kind) {
    case "question":
      pitchOffset = 0.07;
      rateFactor = 0.97;
      break;
    case "exclaim":
      pitchOffset = 0.05;
      rateFactor = 1.02;
      break;
    case "clause":
      pitchOffset = 0.025;
      rateFactor = 1.0;
      break;
    case "end":
      pitchOffset = -0.04;
      rateFactor = 0.95;
      break;
    default:
      pitchOffset = 0;
      rateFactor = 1.0;
  }

  return {
    rate: Number(clamp(baseRate * rateFactor, 0.5, 2.0).toFixed(2)),
    pitch: Number(clamp(basePitch + pitchOffset, 0.5, 2.0).toFixed(2)),
  };
}
