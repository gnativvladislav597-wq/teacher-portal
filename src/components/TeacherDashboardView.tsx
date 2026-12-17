import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  FileText,
  Layers,
  ListChecks,
  Table2,
  Users,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { resolveActiveTeacherProfile } from "../data/initialData";
import { computeStudentAverage, getEctsGrade } from "../utils/grades";
import { DashboardCalendarWidget } from "./AcademicCalendarView";

type EctsKey = "A" | "B" | "C" | "D" | "E" | "FX";

export function TeacherDashboardView() {
  const {
    state,
    updateState,
    setActiveTab,
    firebaseUid,
    cloudBusy,
    seedCloudData,
    openTutorWithPrompt,
  } = usePortal();

  const [selectedEcts, setSelectedEcts] = useState<EctsKey | null>(null);
  const [hoveredEcts, setHoveredEcts] = useState<EctsKey | null>(null);
  const [activeTrendIdx, setActiveTrendIdx] = useState<number | null>(null);

  const selectGroup = (groupKey: string) => {
    const firstJournal = state.journals.find((j) => j.group === groupKey);
    setSelectedEcts(null);
    setActiveTrendIdx(null);
    updateState((prev) => ({
      ...prev,
      selectedGroup: groupKey,
      activeJournalId: firstJournal?.id ?? prev.activeJournalId,
    }));
  };

  const activeGroupCode =
    state.groups.find((g) => g.key === state.selectedGroup)?.code ?? state.selectedGroup;

  const metrics = useMemo(() => {
    const activeStudents = state.studentsData[state.selectedGroup] ?? [];
    const activeJournal =
      state.journals.find((j) => j.id === state.activeJournalId) ??
      state.journals.find((j) => j.group === state.selectedGroup);
    const journalTopics = state.topics.filter(
      (t) =>
        (t.journalId || "j-default") === (activeJournal?.id ?? state.activeJournalId) ||
        (activeJournal?.subject && t.subject === activeJournal.subject)
    );
    const topicIds = journalTopics.map((t) => t.id);

    let sumAvg = 0;
    let countRated = 0;
    let attested = 0;
    const ects: Record<EctsKey, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, FX: 0 };
    const ectsStudents: Record<EctsKey, Array<{ id: number; name: string; avg: number }>> = {
      A: [],
      B: [],
      C: [],
      D: [],
      E: [],
      FX: [],
    };

    activeStudents.forEach((st) => {
      const { avg, count } = computeStudentAverage(st, topicIds.length ? topicIds : undefined);
      if (count > 0) {
        sumAvg += avg;
        countRated++;
        if (avg >= 60) attested++;
        const letter = getEctsGrade(avg).letter as EctsKey;
        const key: EctsKey = letter in ects ? letter : "FX";
        ects[key]++;
        ectsStudents[key].push({ id: st.id, name: st.name, avg });
      }
    });

    (Object.keys(ectsStudents) as EctsKey[]).forEach((k) => {
      ectsStudents[k].sort((a, b) => b.avg - a.avg);
    });

    const overallAvg = countRated > 0 ? (sumAvg / countRated).toFixed(1) : "—";
    const attestPct = countRated > 0 ? Math.round((attested / countRated) * 100) : 100;
    const pendingSubs = state.submissions.filter((s) => s.status === "pending").length;

    const trendTopics = (journalTopics.length ? journalTopics : state.topics.slice(0, 6)).slice(0, 8);
    const trend = trendTopics.map((t) => {
      let tSum = 0;
      let tCount = 0;
      let minScore = 100;
      let maxScore = 0;
      activeStudents.forEach((st) => {
        const val = st.scores[t.id];
        if (typeof val === "number") {
          tSum += val;
          tCount++;
          if (val < minScore) minScore = val;
          if (val > maxScore) maxScore = val;
        }
      });
      return {
        id: t.id,
        label: t.date || t.title.slice(0, 8),
        date: t.date || "—",
        title: t.title,
        avg: tCount > 0 ? Math.round(tSum / tCount) : 82,
        min: tCount > 0 ? minScore : 82,
        max: tCount > 0 ? maxScore : 82,
        ratedCount: tCount,
      };
    });

    const groupComp = state.groups.map((g) => {
      const list = state.studentsData[g.key] ?? [];
      let gSum = 0;
      let gCount = 0;
      list.forEach((st) => {
        Object.values(st.scores).forEach((v) => {
          if (typeof v === "number") {
            gSum += v;
            gCount++;
          }
        });
      });
      return {
        key: g.key,
        code: g.code,
        avg: gCount > 0 ? Math.round(gSum / gCount) : 0,
        count: list.length,
      };
    });

    const ranked = activeStudents
      .map((st) => ({
        id: st.id,
        name: st.name,
        book: st.book,
        ...computeStudentAverage(st, topicIds.length ? topicIds : undefined),
      }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.avg - a.avg);

    const topStudents = ranked.slice(0, 3);
    const attentionStudents = [...ranked]
      .filter((x) => x.avg < 70)
      .sort((a, b) => a.avg - b.avg)
      .slice(0, 4);

    return {
      overallAvg,
      attestPct,
      pendingSubs,
      journalTopicsCount: journalTopics.length,
      ects,
      ectsStudents,
      ectsRatedCount: countRated,
      ectsTotal: countRated || 1,
      trend,
      groupComp,
      topStudents,
      attentionStudents,
    };
  }, [state]);

  const ectsPalette: Array<{ key: EctsKey; label: string; color: string }> = [
    { key: "A", label: "A (90–100)", color: "#059669" },
    { key: "B", label: "B (82–89)", color: "#2563eb" },
    { key: "C", label: "C (74–81)", color: "#4f46e5" },
    { key: "D", label: "D (64–73)", color: "#d97706" },
    { key: "E", label: "E (60–63)", color: "#ea580c" },
    { key: "FX", label: "FX (<60)", color: "#dc2626" },
  ];

  const donutSegments = useMemo(() => {
    const r = 52;
    const c = 2 * Math.PI * r;
    let offset = 0;
    return ectsPalette.map((item) => {
      const val = metrics.ects[item.key];
      const len = (val / metrics.ectsTotal) * c;
      const share = metrics.ectsRatedCount > 0 ? Math.round((val / metrics.ectsRatedCount) * 100) : 0;
      const seg = { ...item, val, len, offset, c, share };
      offset += len;
      return seg;
    });
  }, [metrics]);

  const activeEctsKey = hoveredEcts ?? selectedEcts;
  const activeEctsSegment = activeEctsKey
    ? donutSegments.find((s) => s.key === activeEctsKey) ?? null
    : null;
  const activeTrendPoint =
    activeTrendIdx !== null && metrics.trend[activeTrendIdx]
      ? metrics.trend[activeTrendIdx]
      : metrics.trend[metrics.trend.length - 1] ?? null;
  const resolvedTrendIdx =
    activeTrendIdx !== null && metrics.trend[activeTrendIdx]
      ? activeTrendIdx
      : metrics.trend.length > 0
        ? metrics.trend.length - 1
        : null;

  const activeTeacher = resolveActiveTeacherProfile(state);

  return (
    <div className="space-y-6">
      {/* Editorial Header Toolbar */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab("teacher-profile")}
            title="Перейти до свого профілю та фото"
            className="academic-btn w-12 h-12 rounded-xl overflow-hidden border border-stone-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 flex items-center justify-center shrink-0 hover:border-blue-600"
          >
            {activeTeacher.photoUrl ? (
              <img
                src={activeTeacher.photoUrl}
                alt={activeTeacher.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="text-sm font-bold text-blue-700 dark:text-amber-300">
                {state.currentUser?.avatar || "ВП"}
              </span>
            )}
          </button>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {activeTeacher.location} · {activeTeacher.name}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
              Панель керування викладача
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("teacher-profile")}
            className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 hover:border-blue-600 text-xs font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap"
          >
            Мій профіль і фото
          </button>
          <select
            value={state.selectedGroup}
            onChange={(e) => selectGroup(e.target.value)}
            aria-label="Активна група на панелі"
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
          >
            {state.groups.map((g) => (
              <option key={g.key} value={g.key}>
                Група {g.code}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setActiveTab("journal")}
            className="academic-btn px-4 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-stone-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-2 whitespace-nowrap"
          >
            <Table2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>Відкрити журнал</span>
          </button>
          <button
            type="button"
            onClick={() =>
              openTutorWithPrompt({
                mode: "teacher_method",
                initialPrompt: `Проаналізуй поточну успішність групи ${activeGroupCode} (середній бал: ${metrics.overallAvg}, атестовано: ${metrics.attestPct}%) та запропонуй план корекційних консультацій.`,
                openDrawer: false,
              })
            }
            className="academic-btn px-4 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-xs font-bold flex items-center gap-2 whitespace-nowrap"
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>Аналітика групи з ШІ-тьютором</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ai-assistant")}
            className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap"
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>ШІ-тьютор і методист</span>
          </button>
          {firebaseUid && (
            <button
              type="button"
              onClick={() => void seedCloudData()}
              disabled={cloudBusy}
              className="academic-btn px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
            >
              <CloudUpload className="w-4 h-4 shrink-0" />
              <span>{cloudBusy ? "Синхронізація…" : "Завантажити базу у Firebase"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Editorial KPI Row */}
      <div
        key={`kpi-${state.selectedGroup}`}
        className="subtab-fade-in stagger-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Закріплені групи
            </div>
            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {state.groups.length}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {state.groups.map((g) => g.code).join(" · ")}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800 text-blue-700 dark:text-blue-400 border border-stone-200 dark:border-slate-700">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Середній бал ({activeGroupCode})
            </div>
            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {metrics.overallAvg}
            </div>
            <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-1 tabular-nums">
              Атестовано: {metrics.attestPct}% студентів
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border border-stone-200 dark:border-slate-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Тем у поточному журналі
            </div>
            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {metrics.journalTopicsCount}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Всього матеріалів: {state.topics.length}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800 text-amber-700 dark:text-amber-400 border border-stone-200 dark:border-slate-700">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("homework")}
          className="academic-card text-left bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 rounded-2xl p-5 flex items-start justify-between"
        >
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Очікують перевірки
            </div>
            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {metrics.pendingSubs}
            </div>
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 mt-1 flex items-center gap-1 whitespace-nowrap">
              <span>Перейти до черги</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800 text-rose-700 dark:text-rose-400 border border-stone-200 dark:border-slate-700">
            <ListChecks className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Interactive Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Interactive ECTS Donut */}
        <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Розподіл оцінок ECTS
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Група {activeGroupCode} · натисніть сегмент для деталей
              </p>
            </div>
            {selectedEcts && (
              <button
                type="button"
                onClick={() => setSelectedEcts(null)}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Скинути
              </button>
            )}
          </div>

          <div className="flex items-center justify-center gap-5">
            <svg width="144" height="144" viewBox="0 0 144 144" className="shrink-0">
              <circle
                cx="72"
                cy="72"
                r="52"
                fill="none"
                stroke="currentColor"
                className="text-stone-100 dark:text-slate-800"
                strokeWidth="18"
              />
              {donutSegments.map((seg) => {
                if (seg.val <= 0) return null;
                const isActive = activeEctsKey === seg.key;
                const isDimmed = activeEctsKey !== null && !isActive;
                return (
                  <circle
                    key={seg.key}
                    cx="72"
                    cy="72"
                    r="52"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={isActive ? "21" : "18"}
                    strokeDasharray={`${seg.len} ${seg.c}`}
                    strokeDashoffset={-seg.offset}
                    opacity={isDimmed ? 0.35 : 1}
                    transform="rotate(-90 72 72)"
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredEcts(seg.key)}
                    onMouseLeave={() => setHoveredEcts(null)}
                    onClick={() =>
                      setSelectedEcts((prev) => (prev === seg.key ? null : seg.key))
                    }
                  >
                    <title>{`${seg.label}: ${seg.val} студ. (${seg.share}%)`}</title>
                  </circle>
                );
              })}
              <text
                x="72"
                y="69"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-mono font-bold text-lg tabular-nums"
              >
                {activeEctsSegment ? `${activeEctsSegment.val}` : metrics.overallAvg}
              </text>
              <text
                x="72"
                y="86"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold"
              >
                {activeEctsSegment
                  ? `${activeEctsSegment.key} · ${activeEctsSegment.share}%`
                  : "сер. бал"}
              </text>
            </svg>

            <div className="space-y-1 text-xs flex-1 min-w-0">
              {donutSegments.map((item) => {
                const isActive = activeEctsKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onMouseEnter={() => setHoveredEcts(item.key)}
                    onMouseLeave={() => setHoveredEcts(null)}
                    onClick={() =>
                      setSelectedEcts((prev) => (prev === item.key ? null : item.key))
                    }
                    className={`academic-tab-btn w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-left ${
                      isActive
                        ? "bg-stone-100 dark:bg-slate-800 text-slate-900 dark:text-white"
                        : "hover:bg-stone-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                      {item.val}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200 dark:border-slate-800 text-xs">
            {selectedEcts ? (
              <div key={selectedEcts} className="subtab-fade-in space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Рівень {selectedEcts}: {metrics.ectsStudents[selectedEcts].length} студ.
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("journal")}
                    className="font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    До журналу →
                  </button>
                </div>
                {metrics.ectsStudents[selectedEcts].length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400">
                    У цій категорії наразі немає оцінених студентів.
                  </p>
                ) : (
                  <div className="text-slate-600 dark:text-slate-300 leading-relaxed tabular-nums">
                    {metrics.ectsStudents[selectedEcts]
                      .slice(0, 4)
                      .map((s) => `${s.name} (${s.avg})`)
                      .join(" · ")}
                    {metrics.ectsStudents[selectedEcts].length > 4
                      ? ` · ще ${metrics.ectsStudents[selectedEcts].length - 4}`
                      : ""}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span>Оцінено студентів:</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {metrics.ectsRatedCount}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Interactive Topic Trend Line */}
        <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Динаміка за темами занять
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Наведіть або оберіть точку для діапазону балів
            </p>
          </div>

          <div>
            <svg viewBox="0 0 320 150" className="w-full h-40">
              {[50, 75, 100].map((v) => {
                const y = 125 - ((v - 50) / 50) * 100;
                return (
                  <g key={v}>
                    <line
                      x1="30"
                      y1={y}
                      x2="305"
                      y2={y}
                      stroke="currentColor"
                      className="text-stone-200 dark:text-slate-800"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="4"
                      y={y + 3}
                      className="fill-slate-400 text-[10px] font-mono tabular-nums"
                    >
                      {v}
                    </text>
                  </g>
                );
              })}
              {resolvedTrendIdx !== null && metrics.trend.length > 0 && (
                <line
                  x1={
                    metrics.trend.length === 1
                      ? 165
                      : 45 + (resolvedTrendIdx / Math.max(1, metrics.trend.length - 1)) * 245
                  }
                  y1={20}
                  x2={
                    metrics.trend.length === 1
                      ? 165
                      : 45 + (resolvedTrendIdx / Math.max(1, metrics.trend.length - 1)) * 245
                  }
                  y2={128}
                  stroke="#059669"
                  strokeOpacity="0.35"
                  strokeDasharray="3 3"
                />
              )}
              {metrics.trend.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  points={metrics.trend
                    .map((pt, idx) => {
                      const x = 45 + (idx / Math.max(1, metrics.trend.length - 1)) * 245;
                      const y = 125 - ((Math.max(50, Math.min(100, pt.avg)) - 50) / 50) * 100;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
              )}
              {metrics.trend.map((pt, idx) => {
                const x =
                  metrics.trend.length === 1
                    ? 165
                    : 45 + (idx / Math.max(1, metrics.trend.length - 1)) * 245;
                const y = 125 - ((Math.max(50, Math.min(100, pt.avg)) - 50) / 50) * 100;
                const isSelected = resolvedTrendIdx === idx;
                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveTrendIdx(idx)}
                    onClick={() => setActiveTrendIdx(idx)}
                  >
                    <title>{`${pt.title}: середній бал ${pt.avg} (${pt.min}–${pt.max})`}</title>
                    <circle cx={x} cy={y} r="11" fill="transparent" />
                    {isSelected && (
                      <circle
                        cx={x}
                        cy={y}
                        r="8"
                        fill="#059669"
                        fillOpacity="0.18"
                        stroke="#059669"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? "5" : "4"}
                      fill="#059669"
                    />
                    <text
                      x={x}
                      y={y - 10}
                      textAnchor="middle"
                      className={`font-mono text-[10px] font-bold tabular-nums ${
                        isSelected
                          ? "fill-emerald-700 dark:fill-emerald-300"
                          : "fill-slate-700 dark:fill-slate-200"
                      }`}
                    >
                      {pt.avg}
                    </text>
                    <text
                      x={x}
                      y="143"
                      textAnchor="middle"
                      className={`font-mono text-[9px] tabular-nums ${
                        isSelected ? "fill-slate-900 dark:fill-white font-bold" : "fill-slate-400"
                      }`}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="pt-3 border-t border-stone-200 dark:border-slate-800 text-xs">
            {activeTrendPoint ? (
              <div
                key={activeTrendPoint.id}
                className="subtab-fade-in flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">
                    {activeTrendPoint.title}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Дата: {activeTrendPoint.date} · Оцінено: {activeTrendPoint.ratedCount}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="font-bold text-emerald-700 dark:text-emerald-400">
                    Сер. {activeTrendPoint.avg} б.
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeTrendPoint.min}–{activeTrendPoint.max}
                  </div>
                </div>
              </div>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">Немає даних за темами.</span>
            )}
          </div>
        </div>

        {/* Group Comparison Bars */}
        <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Порівняння груп
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Натисніть на групу для перемикання контексту
            </p>
          </div>
          <div className="space-y-2">
            {metrics.groupComp.map((g) => {
              const isSelected = g.key === state.selectedGroup;
              return (
                <button
                  key={g.code}
                  type="button"
                  onClick={() => selectGroup(g.key)}
                  className={`academic-tab-btn w-full text-left p-2.5 rounded-xl border space-y-1.5 ${
                    isSelected
                      ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/30"
                      : "border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {g.code}{" "}
                      <span className="font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                        · {g.count} студ.
                      </span>
                    </span>
                    <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">
                      {g.avg > 0 ? `${g.avg} / 100` : "—"}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isSelected ? "bg-blue-700 dark:bg-blue-500" : "bg-slate-400 dark:bg-slate-600"
                      }`}
                      style={{ width: `${g.avg}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Leaders & Attention Needed */}
      {(metrics.topStudents.length > 0 || metrics.attentionStudents.length > 0) && (
        <div
          key={`lists-${state.selectedGroup}`}
          className="subtab-fade-in grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Лідери рейтингу ({activeGroupCode})</span>
            </h3>
            <div className="divide-y divide-stone-200 dark:divide-slate-800 text-xs">
              {metrics.topStudents.map((st, idx) => (
                <div
                  key={st.id}
                  className="academic-row flex items-center justify-between px-1.5 py-2.5 first:pt-1.5 last:pb-1.5 rounded-lg"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    <span className="font-mono text-slate-400 mr-2 tabular-nums">
                      0{idx + 1}.
                    </span>
                    {st.name}
                  </span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {st.avg} / 100
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Потребують додаткової уваги (&lt; 70 б.)</span>
            </h3>
            {metrics.attentionStudents.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold py-2">
                Усі оцінені студенти групи мають стабільно високі результати (≥ 70 балів).
              </p>
            ) : (
              <div className="divide-y divide-stone-200 dark:divide-slate-800 text-xs">
                {metrics.attentionStudents.map((st) => (
                  <div
                    key={st.id}
                    className="academic-row flex flex-wrap items-center justify-between gap-2 px-1.5 py-2.5 first:pt-1.5 last:pb-1.5 rounded-lg"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {st.name}
                      </span>
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                        {st.avg} / 100
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          openTutorWithPrompt({
                            mode: "teacher_method",
                            initialPrompt: `Склади короткий індивідуальний план відпрацювання та 3 практичні завдання для студента ${st.name} (поточний середній бал: ${st.avg}/100).`,
                            openDrawer: true,
                          })
                        }
                        className="academic-btn px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-amber-800 dark:text-amber-300 font-bold text-[11px] hover:bg-stone-100 dark:hover:bg-slate-700 flex items-center gap-1 whitespace-nowrap"
                      >
                        <Bot className="w-3 h-3" />
                        <span>ШІ-план</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("journal")}
                        className="academic-btn px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-700 text-white font-bold text-[11px] hover:opacity-90 whitespace-nowrap"
                      >
                        Журнал
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Academic Calendar Widget */}
      <DashboardCalendarWidget
        title="Календар викладача: події, дедлайни та консультації"
        defaultGroupCode="Усі"
      />

      {/* Quick Workflows */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            tab: "attendance" as const,
            icon: <ClipboardCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />,
            title: "Облік відвідуваності",
            desc: "Клікабельна матриця відвідування пар (П / ПП / Н) з автоматичним підрахунком %.",
          },
          {
            tab: "reports" as const,
            icon: <FileText className="w-5 h-5 text-amber-700 dark:text-amber-400" />,
            title: "Відомість Н-5.01",
            desc: "Автоматичне формування семестрової відомості успішності для друку та CSV.",
          },
          {
            tab: "materials" as const,
            icon: <BookOpen className="w-5 h-5 text-blue-700 dark:text-blue-400" />,
            title: "Матеріали та SQL-тренажер",
            desc: "Керуйте лекціями, презентаціями, відео та інтерактивними завданнями з БД.",
          },
        ].map((card) => (
          <button
            key={card.tab}
            type="button"
            onClick={() => setActiveTab(card.tab)}
            className="academic-card text-left bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 rounded-2xl p-5 flex flex-col justify-between gap-3"
          >
            <div className="p-2.5 w-fit rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700">
              {card.icon}
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {card.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {card.desc}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
