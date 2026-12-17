import type { PortalLang, TimetableItem } from "../types";
import { localizeDiscipline, localizeGroupLabel } from "../i18n/translations";

export interface ScheduleDeadlineForIcs {
  id: string;
  title: string;
  due: string;
  kind: string;
  subject: string;
}

export interface TimetableIcsOptions {
  items: TimetableItem[];
  deadlines?: ScheduleDeadlineForIcs[];
  includeDeadlines?: boolean;
  /** 1 = single week, >1 = RRULE:FREQ=WEEKLY;COUNT=repeatWeeks */
  repeatWeeks?: number;
  /** Minutes before class start for VALARM; 0 disables alarm */
  reminderMinutes?: number;
  lang?: PortalLang;
  calendarName?: string;
  referenceDate?: Date;
}

type IcalWeekday = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";

interface DayMapping {
  jsDay: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  byDay: IcalWeekday;
}

const DAY_MAPPINGS: Array<{ keys: string[]; mapping: DayMapping }> = [
  { keys: ["понеділок", "пн", "monday", "mon"], mapping: { jsDay: 1, byDay: "MO" } },
  { keys: ["вівторок", "вт", "tuesday", "tue"], mapping: { jsDay: 2, byDay: "TU" } },
  { keys: ["середа", "ср", "wednesday", "wed"], mapping: { jsDay: 3, byDay: "WE" } },
  { keys: ["четвер", "чт", "thursday", "thu"], mapping: { jsDay: 4, byDay: "TH" } },
  {
    keys: ["п’ятниця", "п'ятниця", "пятниця", "пт", "friday", "fri"],
    mapping: { jsDay: 5, byDay: "FR" },
  },
  { keys: ["субота", "сб", "saturday", "sat"], mapping: { jsDay: 6, byDay: "SA" } },
  { keys: ["неділя", "нд", "sunday", "sun"], mapping: { jsDay: 0, byDay: "SU" } },
];

const DEFAULT_PERIOD_TIMES: Record<number, { start: [number, number]; end: [number, number] }> = {
  1: { start: [8, 30], end: [9, 50] },
  2: { start: [10, 5], end: [11, 25] },
  3: { start: [11, 40], end: [13, 0] },
  4: { start: [13, 20], end: [14, 40] },
  5: { start: [14, 50], end: [16, 10] },
  6: { start: [16, 20], end: [17, 40] },
};

const KYIV_VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Kyiv",
  "X-LIC-LOCATION:Europe/Kyiv",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0300",
  "TZNAME:EEST",
  "DTSTART:19700329T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0300",
  "TZOFFSETTO:+0200",
  "TZNAME:EET",
  "DTSTART:19701025T040000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

function formatYyyymmdd(date: Date): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

function formatUtcTimestamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * RFC 5545 line folding at max 75 UTF-8 octets per line.
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    const limit = chunks.length === 0 ? 75 : 74; // continuation line starts with 1 space
    if (currentBytes + chBytes > limit && current.length > 0) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks.join("\r\n ");
}

function resolveDayMapping(dayStr: string): DayMapping {
  const normalized = dayStr.trim().toLowerCase();
  for (const entry of DAY_MAPPINGS) {
    if (entry.keys.some((k) => normalized === k || normalized.startsWith(k))) {
      return entry.mapping;
    }
  }
  return { jsDay: 1, byDay: "MO" };
}

function resolveDateInCurrentWeek(referenceDate: Date, targetJsDay: number): Date {
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const mondayBasedToday = (ref.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
  const mondayBasedTarget = (targetJsDay + 6) % 7;
  const monday = new Date(ref);
  monday.setDate(ref.getDate() - mondayBasedToday);
  const result = new Date(monday);
  result.setDate(monday.getDate() + mondayBasedTarget);
  return result;
}

function parseClassTimeRange(
  timeStr: string,
  periodNum: number
): { start: [number, number]; end: [number, number] } {
  const matches = Array.from(timeStr.matchAll(/\b(\d{1,2})[:.](\d{2})\b/g));
  if (matches.length >= 2) {
    const sh = Math.min(23, Math.max(0, Number(matches[0][1])));
    const sm = Math.min(59, Math.max(0, Number(matches[0][2])));
    const eh = Math.min(23, Math.max(0, Number(matches[1][1])));
    const em = Math.min(59, Math.max(0, Number(matches[1][2])));
    return { start: [sh, sm], end: [eh, em] };
  }
  if (matches.length === 1) {
    const sh = Math.min(23, Math.max(0, Number(matches[0][1])));
    const sm = Math.min(59, Math.max(0, Number(matches[0][2])));
    const totalEndMin = Math.min(23 * 60 + 59, sh * 60 + sm + 80);
    return {
      start: [sh, sm],
      end: [Math.floor(totalEndMin / 60), totalEndMin % 60],
    };
  }
  return DEFAULT_PERIOD_TIMES[periodNum] ?? DEFAULT_PERIOD_TIMES[1];
}

function parseDeadlineDate(
  due: string
): { dateStr: string; startTimeStr?: string; endTimeStr?: string } | null {
  const isoMatch = due.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{1,2}):(\d{2}))?/);
  if (isoMatch) {
    const dateStr = `${isoMatch[1]}${isoMatch[2]}${isoMatch[3]}`;
    if (isoMatch[4] && isoMatch[5]) {
      const hh = Math.min(23, Math.max(0, Number(isoMatch[4])));
      const mm = Math.min(59, Math.max(0, Number(isoMatch[5])));
      const totalMin = hh * 60 + mm;
      const startMin = totalMin >= 23 * 60 + 45 ? 23 * 60 + 30 : totalMin;
      const endMin = Math.min(23 * 60 + 59, startMin + 30);
      return {
        dateStr,
        startTimeStr: `${pad2(Math.floor(startMin / 60))}${pad2(startMin % 60)}00`,
        endTimeStr: `${pad2(Math.floor(endMin / 60))}${pad2(endMin % 60)}00`,
      };
    }
    return { dateStr };
  }
  const euMatch = due.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})/);
  if (euMatch) {
    return { dateStr: `${euMatch[3]}${euMatch[2]}${euMatch[1]}` };
  }
  return null;
}

function addOneDayToYyyymmdd(yyyymmdd: string): string {
  const y = Number(yyyymmdd.slice(0, 4));
  const m = Number(yyyymmdd.slice(4, 6)) - 1;
  const d = Number(yyyymmdd.slice(6, 8));
  const next = new Date(y, m, d + 1);
  return formatYyyymmdd(next);
}

function sanitizeSafeUidPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._-]/g, "-");
}

export function buildTimetableIcs(options: TimetableIcsOptions): string {
  const {
    items,
    deadlines = [],
    includeDeadlines = false,
    repeatWeeks = 16,
    reminderMinutes = 15,
    lang = "ua",
    calendarName,
    referenceDate = new Date(),
  } = options;

  const isEn = lang === "en";
  const dtStamp = formatUtcTimestamp(referenceDate);
  const calTitle =
    calendarName || (isEn ? "Class Schedule — LNUP Stryi College" : "Розклад занять — Стрийський коледж ЛНУП");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LNUP Stryi College//Academic Timetable//UK",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calTitle)}`,
    "X-WR-TIMEZONE:Europe/Kyiv",
    ...KYIV_VTIMEZONE,
  ];

  items.forEach((item) => {
    const dayInfo = resolveDayMapping(item.day);
    const classDate = resolveDateInCurrentWeek(referenceDate, dayInfo.jsDay);
    const dateStr = formatYyyymmdd(classDate);
    const { start, end } = parseClassTimeRange(item.time, item.num);

    const startTimeStr = `${pad2(start[0])}${pad2(start[1])}00`;
    const endTimeStr = `${pad2(end[0])}${pad2(end[1])}00`;

    const subject = localizeDiscipline(item.subject, lang);
    const room = localizeDiscipline(item.room, lang);
    const groupLabel = localizeGroupLabel(item.group, lang);

    const summary = isEn
      ? `Period ${item.num}: ${subject} (${groupLabel})`
      : `${item.num} пара: ${subject} (${groupLabel})`;

    const descriptionParts = [
      isEn ? `Group: ${groupLabel}` : `Група: ${groupLabel}`,
      isEn ? `Lecturer: ${item.teacher}` : `Викладач: ${item.teacher}`,
      isEn ? `Period #${item.num} (${item.time})` : `Пара №${item.num} (${item.time})`,
    ];
    if (item.link && /^https?:\/\//i.test(item.link.trim())) {
      descriptionParts.push(
        isEn ? `Video Meeting: ${item.link.trim()}` : `Відеозустріч: ${item.link.trim()}`
      );
    }

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${sanitizeSafeUidPart(item.id)}-${sanitizeSafeUidPart(item.group)}@stryi-college.edu.ua`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;TZID=Europe/Kyiv:${dateStr}T${startTimeStr}`);
    lines.push(`DTEND;TZID=Europe/Kyiv:${dateStr}T${endTimeStr}`);
    if (repeatWeeks > 1) {
      lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${dayInfo.byDay};COUNT=${Math.min(52, Math.round(repeatWeeks))}`);
    }
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    if (room) {
      lines.push(`LOCATION:${escapeIcsText(room)}`);
    }
    lines.push(`DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`);
    if (item.link && /^https?:\/\//i.test(item.link.trim())) {
      lines.push(`URL:${item.link.trim()}`);
    }
    lines.push(`CATEGORIES:${escapeIcsText(groupLabel)}`);
    lines.push("STATUS:CONFIRMED");
    lines.push("TRANSP:OPAQUE");

    if (reminderMinutes > 0) {
      lines.push("BEGIN:VALARM");
      lines.push("ACTION:DISPLAY");
      lines.push(`TRIGGER:-PT${Math.round(reminderMinutes)}M`);
      lines.push(
        `DESCRIPTION:${escapeIcsText(isEn ? `Upcoming class: ${subject}` : `Скоро пара: ${subject}`)}`
      );
      lines.push("END:VALARM");
    }

    lines.push("END:VEVENT");
  });

  if (includeDeadlines && deadlines.length > 0) {
    deadlines.forEach((d) => {
      const parsed = parseDeadlineDate(d.due);
      if (!parsed) return;

      lines.push("BEGIN:VEVENT");
      lines.push(`UID:deadline-${sanitizeSafeUidPart(d.id)}@stryi-college.edu.ua`);
      lines.push(`DTSTAMP:${dtStamp}`);
      if (parsed.startTimeStr && parsed.endTimeStr) {
        lines.push(`DTSTART;TZID=Europe/Kyiv:${parsed.dateStr}T${parsed.startTimeStr}`);
        lines.push(`DTEND;TZID=Europe/Kyiv:${parsed.dateStr}T${parsed.endTimeStr}`);
      } else {
        lines.push(`DTSTART;VALUE=DATE:${parsed.dateStr}`);
        lines.push(`DTEND;VALUE=DATE:${addOneDayToYyyymmdd(parsed.dateStr)}`);
      }
      lines.push(
        `SUMMARY:${escapeIcsText(isEn ? `[Deadline] ${d.title}` : `[Дедлайн] ${d.title}`)}`
      );
      lines.push(
        `DESCRIPTION:${escapeIcsText(`${d.kind} · ${d.subject}`)}`
      );
      lines.push(`CATEGORIES:${escapeIcsText(d.kind)}`);
      lines.push("STATUS:CONFIRMED");
      if (reminderMinutes > 0) {
        lines.push("BEGIN:VALARM");
        lines.push("ACTION:DISPLAY");
        lines.push("TRIGGER:-PT60M");
        lines.push(
          `DESCRIPTION:${escapeIcsText(isEn ? `Deadline reminder: ${d.title}` : `Нагадування про дедлайн: ${d.title}`)}`
        );
        lines.push("END:VALARM");
      }
      lines.push("END:VEVENT");
    });
  }

  lines.push("END:VCALENDAR");

  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

export function downloadIcsContent(icsContent: string, filename: string): void {
  const safeName = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
