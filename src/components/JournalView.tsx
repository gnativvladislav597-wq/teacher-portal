import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  BookPlus,
  Bot,
  ChevronRight,
  Download,
  FileText,
  PlusCircle,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { DISCIPLINES } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { GradeScale, MaterialType, StudentRecord } from "../types";
import {
  computeStudentAverage,
  exportJournalCsv,
  FIVE_SCALE,
  formatScoreValue,
  getFiveRow,
  getScoreTone,
  parseGradeInput,
  toFiveScale,
} from "../utils/grades";
import { getTodayDdMm } from "./AcademicCalendarView";

export function JournalView() {
  const {
    state,
    updateState,
    setActiveTab,
    updateStudentScore,
    batchGradeGroup,
    addTopic,
    deleteTopic,
    addGroup,
    addStudents,
    addJournal,
    showToast,
    openTutorWithPrompt,
  } = usePortal();

  const [searchStudent, setSearchStudent] = useState("");
  const [editingCell, setEditingCell] = useState<{
    student: StudentRecord;
    topicId: string;
    topicTitle: string;
  } | null>(null);
  const [gradeInput, setGradeInput] = useState("");

  // Modals
  const [topicModal, setTopicModal] = useState(false);
  const [batchModal, setBatchModal] = useState(false);
  const [groupModal, setGroupModal] = useState(false);
  const [studentModal, setStudentModal] = useState(false);
  const [journalModal, setJournalModal] = useState(false);

  // Forms
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicType, setNewTopicType] = useState<MaterialType>("lab");
  const [newTopicDate, setNewTopicDate] = useState(() => getTodayDdMm());

  const [batchTopicId, setBatchTopicId] = useState("");
  const [batchValue, setBatchValue] = useState("85");

  const [newGroupCode, setNewGroupCode] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  const [newGroupStudents, setNewGroupStudents] = useState("");

  const [addStudentGroup, setAddStudentGroup] = useState(state.selectedGroup);
  const [addStudentNames, setAddStudentNames] = useState("");

  const [newJournalSubj, setNewJournalSubj] = useState("");
  const [newJournalGroup, setNewJournalGroup] = useState(state.selectedGroup);
  const [sortMode, setSortMode] = useState<"default" | "name" | "avg-desc" | "avg-asc">("default");
  const [topicTypeFilter, setTopicTypeFilter] = useState<"all" | MaterialType>("all");
  const [riskFilter, setRiskFilter] = useState<"all" | "risk" | "gaps" | "leaders">("all");
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [focusedTopicId, setFocusedTopicId] = useState<string | null>(null);

  const scale: GradeScale = state.gradeScale;
  const groupJournals = useMemo(
    () => state.journals.filter((j) => j.group === state.selectedGroup),
    [state.journals, state.selectedGroup]
  );
  const activeJournal =
    state.journals.find((j) => j.id === state.activeJournalId) ?? groupJournals[0] ?? null;

  const journalTopics = useMemo(() => {
    if (!activeJournal) return [];
    return state.topics.filter((t) => {
      const matchesJournal =
        (t.journalId || "j-default") === activeJournal.id ||
        (t.subject && t.subject === activeJournal.subject);
      if (!matchesJournal) return false;
      if (topicTypeFilter === "all") return true;
      return t.type === topicTypeFilter;
    });
  }, [state.topics, activeJournal, topicTypeFilter]);

  const studentAnalyticsMap = useMemo(() => {
    const raw = state.studentsData[state.selectedGroup] ?? [];
    const topicIds = journalTopics.map((t) => t.id);
    const map = new Map<
      number,
      {
        avg: number;
        count: number;
        nbCount: number;
        emptyCount: number;
        isRisk: boolean;
        hasGaps: boolean;
        isLeader: boolean;
        points: number[];
      }
    >();

    raw.forEach((st) => {
      const { avg, count } = computeStudentAverage(st, topicIds);
      let nbCount = 0;
      let emptyCount = 0;
      const points: number[] = [];
      topicIds.forEach((tid) => {
        const val = st.scores[tid];
        if (val === "Н/Б") nbCount++;
        else if (val === undefined || val === null) emptyCount++;
        else if (typeof val === "number") points.push(val);
      });
      const isRisk = (count > 0 && avg < 60) || nbCount >= 2 || emptyCount >= 2;
      const hasGaps = nbCount > 0 || emptyCount > 0;
      const isLeader = count > 0 && avg >= 90 && nbCount === 0;
      map.set(st.id, { avg, count, nbCount, emptyCount, isRisk, hasGaps, isLeader, points });
    });
    return map;
  }, [state.studentsData, state.selectedGroup, journalTopics]);

  const students = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    const raw = state.studentsData[state.selectedGroup] ?? [];
    const filtered = raw.filter((st) => {
      const matchesQ =
        !q || st.name.toLowerCase().includes(q) || st.book.toLowerCase().includes(q);
      if (!matchesQ) return false;
      if (riskFilter === "all") return true;
      const meta = studentAnalyticsMap.get(st.id);
      if (!meta) return true;
      if (riskFilter === "risk") return meta.isRisk;
      if (riskFilter === "gaps") return meta.hasGaps;
      if (riskFilter === "leaders") return meta.isLeader;
      return true;
    });

    if (sortMode === "default") return filtered;
    const topicIds = journalTopics.map((t) => t.id);
    return [...filtered].sort((a, b) => {
      if (sortMode === "name") return a.name.localeCompare(b.name, "uk");
      const avgA = computeStudentAverage(a, topicIds).avg;
      const avgB = computeStudentAverage(b, topicIds).avg;
      return sortMode === "avg-desc" ? avgB - avgA : avgA - avgB;
    });
  }, [
    state.studentsData,
    state.selectedGroup,
    searchStudent,
    sortMode,
    journalTopics,
    riskFilter,
    studentAnalyticsMap,
  ]);

  const groupSummary = useMemo(() => {
    const raw = state.studentsData[state.selectedGroup] ?? [];
    const topicIds = journalTopics.map((t) => t.id);
    let totalAvg = 0;
    let ratedStudents = 0;
    let attested = 0;
    let emptyCells = 0;
    let riskCount = 0;
    let gapsCount = 0;
    let leadersCount = 0;

    raw.forEach((st) => {
      const meta = studentAnalyticsMap.get(st.id);
      if (!meta) return;
      if (meta.count > 0) {
        totalAvg += meta.avg;
        ratedStudents++;
        if (meta.avg >= 60) attested++;
      }
      emptyCells += meta.emptyCount;
      if (meta.isRisk) riskCount++;
      if (meta.hasGaps) gapsCount++;
      if (meta.isLeader) leadersCount++;
    });

    const topicStats = journalTopics.map((t) => {
      const nums: number[] = [];
      let nb = 0;
      raw.forEach((st) => {
        const v = st.scores[t.id];
        if (typeof v === "number") nums.push(v);
        else if (v === "Н/Б") nb++;
      });
      const avg = nums.length > 0 ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0;
      const min = nums.length > 0 ? Math.min(...nums) : 0;
      const max = nums.length > 0 ? Math.max(...nums) : 0;
      return {
        id: t.id,
        title: t.title,
        date: t.date,
        avg,
        min,
        max,
        rated: nums.length,
        total: Math.max(1, raw.length),
        nb,
        completionPct: raw.length > 0 ? Math.round((nums.length / raw.length) * 100) : 0,
      };
    });

    return {
      totalStudents: raw.length,
      groupAvg: ratedStudents > 0 ? Math.round(totalAvg / ratedStudents) : 0,
      attested,
      ratedStudents,
      emptyCells,
      riskCount,
      gapsCount,
      leadersCount,
      topicStats,
      topicIdsCount: topicIds.length,
    };
  }, [state.studentsData, state.selectedGroup, journalTopics, studentAnalyticsMap]);

  const activeGroupInfo = state.groups.find((g) => g.key === state.selectedGroup);

  const changeGroup = (groupKey: string) => {
    const js = state.journals.filter((j) => j.group === groupKey);
    updateState((prev) => ({
      ...prev,
      selectedGroup: groupKey,
      activeJournalId: js[0]?.id ?? "",
    }));
  };

  const openGradeDialog = (student: StudentRecord, topicId: string, topicTitle: string) => {
    const cur = student.scores[topicId];
    setEditingCell({ student, topicId, topicTitle });
    if (typeof cur === "number") {
      setGradeInput(scale === "5" ? String(toFiveScale(cur)) : String(cur));
    } else if (cur === "Н/Б") {
      setGradeInput("Н/Б");
    } else {
      setGradeInput("");
    }
  };

  const openFirstEmptyCell = () => {
    for (const t of journalTopics) {
      for (const st of students) {
        const val = st.scores[t.id];
        if (val === undefined || val === null) {
          openGradeDialog(st, t.id, t.title);
          return;
        }
      }
    }
    showToast("Усі видимі клітинки журналу вже заповнені", "info");
  };

  const gradeHint = useMemo(() => {
    if (!gradeInput.trim()) return "";
    const parsed = parseGradeInput(gradeInput, scale);
    if (parsed.error) return parsed.error;
    if (parsed.value === "Н/Б") return "Відсутній на занятті";
    const num = parsed.value!;
    const row = getFiveRow(num);
    return scale === "5"
      ? `Збережеться як ${num} зі 100 («${row.label}»)`
      : `За 5-бальною шкалою: ${row.g} · ${row.label}`;
  }, [gradeInput, scale]);

  const saveGrade = (moveNext: boolean) => {
    if (!editingCell) return;
    const parsed = parseGradeInput(gradeInput, scale);
    if (parsed.error || parsed.value === undefined) {
      showToast(parsed.error || "Некоректне значення", "error");
      return;
    }
    updateStudentScore(
      state.selectedGroup,
      editingCell.student.id,
      editingCell.topicId,
      parsed.value
    );
    if (moveNext) {
      const idx = students.findIndex((s) => s.id === editingCell.student.id);
      const nextSt = idx >= 0 ? students[idx + 1] : undefined;
      if (nextSt) {
        openGradeDialog(nextSt, editingCell.topicId, editingCell.topicTitle);
        return;
      }
      showToast("Досягнуто кінця списку групи", "info");
    }
    setEditingCell(null);
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    saveGrade(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Електронний журнал успішності
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activeJournal?.subject || "Оберіть предмет"} · Група {activeGroupInfo?.code} · Клікабельна матриця балів
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAnalytics((v) => !v)}
            className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-blue-600 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span>{showAnalytics ? "Сховати аналітику ризиків" : "Показати аналітику ризиків"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Навчальна група
            </label>
            <select
              value={state.selectedGroup}
              onChange={(e) => changeGroup(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
            >
              {state.groups.map((g) => (
                <option key={g.key} value={g.key}>
                  Група {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Предмет (журнал)
            </label>
            <select
              value={activeJournal?.id ?? ""}
              onChange={(e) =>
                updateState((prev) => ({ ...prev, activeJournalId: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
            >
              {groupJournals.length === 0 ? (
                <option value="">Немає журналів</option>
              ) : (
                groupJournals.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.subject}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Пошук студента
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="ПІБ або залікова…"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-500 mb-1">
              Шкала оцінювання
            </span>
            <div className="grid grid-cols-2 rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
              <button
                type="button"
                onClick={() => updateState((prev) => ({ ...prev, gradeScale: "100" }))}
                className={`academic-tab-btn py-2 ${
                  scale === "100"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                100 балів
              </button>
              <button
                type="button"
                onClick={() => updateState((prev) => ({ ...prev, gradeScale: "5" }))}
                className={`academic-tab-btn py-2 ${
                  scale === "5"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                5 балів
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setNewTopicTitle("");
              setTopicModal(true);
            }}
            className="academic-btn px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Нова тема</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setBatchTopicId(journalTopics[0]?.id ?? "");
              setBatchValue(scale === "5" ? "4" : "85");
              setBatchModal(true);
            }}
            className="academic-btn px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1.5"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Масова оцінка</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNewJournalGroup(state.selectedGroup);
              setJournalModal(true);
            }}
            className="academic-btn px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <BookPlus className="w-3.5 h-3.5" />
            <span>Новий журнал</span>
          </button>

          <button
            type="button"
            onClick={() => setGroupModal(true)}
            className="academic-btn px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Нова група</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAddStudentGroup(state.selectedGroup);
              setStudentModal(true);
            }}
            className="academic-btn px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Додати студентів</span>
          </button>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className="academic-btn px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>Відомість Н-5.01</span>
            </button>
            <button
              type="button"
              onClick={() => {
                exportJournalCsv(
                  activeGroupInfo?.code || state.selectedGroup,
                  activeJournal?.subject || "Предмет",
                  state.studentsData[state.selectedGroup] ?? [],
                  journalTopics
                );
                showToast("Журнал експортовано у CSV", "success");
              }}
              className="academic-btn px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Експорт CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Journal Risk Analytics & Interactive Topic Chart */}
      {showAnalytics && (
        <section className="accordion-fade-in academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Risk Filters Summary */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              {[
                {
                  id: "all" as const,
                  label: "Усі студенти",
                  value: groupSummary.totalStudents,
                  sub: `Середній: ${groupSummary.groupAvg || "—"}`,
                  tone: "text-slate-900 dark:text-white",
                },
                {
                  id: "risk" as const,
                  label: "Група ризику",
                  value: groupSummary.riskCount,
                  sub: "< 60 б. або ≥ 2 пропуски",
                  tone: groupSummary.riskCount > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400",
                },
                {
                  id: "gaps" as const,
                  label: "Є пропуски / борги",
                  value: groupSummary.gapsCount,
                  sub: `Порожніх: ${groupSummary.emptyCells}`,
                  tone: groupSummary.gapsCount > 0 ? "text-amber-700 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400",
                },
                {
                  id: "leaders" as const,
                  label: "Відмінники (90+)",
                  value: groupSummary.leadersCount,
                  sub: `Атестовано: ${groupSummary.attested}/${groupSummary.ratedStudents}`,
                  tone: "text-emerald-700 dark:text-emerald-400",
                },
              ].map((card) => {
                const active = riskFilter === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setRiskFilter(card.id)}
                    className={`academic-card text-left p-3.5 rounded-xl border flex flex-col justify-between ${
                      active
                        ? "border-blue-700 bg-blue-50/60 dark:bg-blue-950/30"
                        : "border-stone-200 dark:border-slate-800 bg-stone-50/50 dark:bg-slate-950/40 hover:border-stone-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {card.label}
                    </div>
                    <div className={`font-display text-2xl font-bold mt-1 tabular-nums ${card.tone}`}>
                      {card.value}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                      {card.sub}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Interactive SVG Topic Distribution Chart */}
            <div className="lg:col-span-7 border border-stone-200 dark:border-slate-800 rounded-xl p-4 bg-stone-50/50 dark:bg-slate-950/40 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Успішність та охоплення за темами
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Натисніть на стовпчик, щоб підсвітити колонку у таблиці
                  </p>
                </div>
                {focusedTopicId && (
                  <button
                    type="button"
                    onClick={() => setFocusedTopicId(null)}
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    Скинути фокус теми
                  </button>
                )}
              </div>

              {groupSummary.topicStats.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Додайте теми у журнал для побудови графіка.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {groupSummary.topicStats.map((ts) => {
                      const isFocused = focusedTopicId === ts.id;
                      const barColor =
                        ts.avg >= 82
                          ? "bg-emerald-600"
                          : ts.avg >= 60
                            ? "bg-blue-700"
                            : "bg-amber-600";
                      return (
                        <button
                          key={ts.id}
                          type="button"
                          onClick={() => setFocusedTopicId(isFocused ? null : ts.id)}
                          className={`academic-card text-left p-2.5 rounded-lg border space-y-2 ${
                            isFocused
                              ? "border-blue-700 bg-white dark:bg-slate-900"
                              : "border-stone-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 hover:border-blue-500"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                            <span className="text-slate-500">{ts.date}</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {ts.rated > 0 ? `${ts.avg}` : "—"}
                            </span>
                          </div>
                          <div className="h-14 flex items-end gap-1.5 px-1 bg-stone-100 dark:bg-slate-800/80 rounded">
                            <div
                              className={`w-1/2 rounded-t transition-all ${barColor}`}
                              style={{ height: `${Math.max(8, ts.avg)}%` }}
                              title={`Середній бал: ${ts.avg}`}
                            />
                            <div
                              className="w-1/2 rounded-t bg-slate-400 dark:bg-slate-600 transition-all"
                              style={{ height: `${Math.max(8, ts.completionPct)}%` }}
                              title={`Оцінено студентів: ${ts.completionPct}%`}
                            />
                          </div>
                          <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {ts.title}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                            {ts.rated}/{ts.total} · {ts.rated > 0 ? `${ts.min}–${ts.max}` : "немає балів"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Лівий стовпчик: середній бал теми · Правий: % оцінених робіт</span>
                    {groupSummary.riskCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          openTutorWithPrompt({
                            mode: "teacher_method",
                            discipline: activeJournal?.subject || "WEB-технології та WEB-дизайн",
                            initialPrompt: `У групі ${activeGroupInfo?.code} виявлено ${groupSummary.riskCount} студентів у групі ризику (середній бал групи: ${groupSummary.groupAvg}). Запропонуй короткий план консультації та диференційованого відпрацювання прогалин.`,
                            openDrawer: true,
                          })
                        }
                        className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>Згенерувати ШІ-план роботи з групою ризику</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Info, Quick Stats & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            Показано:{" "}
            <strong className="text-slate-900 dark:text-white tabular-nums">
              {students.length} з {groupSummary.totalStudents}
            </strong>
          </span>
          <span>
            Сер. бал:{" "}
            <strong className="text-blue-700 dark:text-blue-400 tabular-nums">
              {groupSummary.groupAvg || "—"}
            </strong>
          </span>
          <span>
            Атестовано:{" "}
            <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">
              {groupSummary.attested}/{groupSummary.ratedStudents}
            </strong>
          </span>
          {groupSummary.emptyCells > 0 && (
            <button
              type="button"
              onClick={openFirstEmptyCell}
              className="text-amber-700 dark:text-amber-300 font-semibold tabular-nums hover:underline"
              title="Перейти до першої порожньої клітинки"
            >
              Порожніх клітинок: {groupSummary.emptyCells} →
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={topicTypeFilter}
            onChange={(e) => setTopicTypeFilter(e.target.value as "all" | MaterialType)}
            aria-label="Фільтр колонок журналу"
            className="bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <option value="all">Усі типи колонок</option>
            <option value="lab">Лабораторні</option>
            <option value="lecture">Лекції</option>
            <option value="exam">МКР / Залік</option>
          </select>
          <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as typeof sortMode)}
              aria-label="Сортування списку студентів"
              className="bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-semibold"
            >
              <option value="default">За списком</option>
              <option value="name">За прізвищем (А–Я)</option>
              <option value="avg-desc">Рейтинг (спадання)</option>
              <option value="avg-asc">Рейтинг (зростання)</option>
            </select>
          </label>
          {FIVE_SCALE.map((r, i) => {
            const max = i === 0 ? 100 : FIVE_SCALE[i - 1].min - 1;
            return (
              <span key={r.g} className="hidden xl:inline tabular-nums font-mono text-[11px]">
                <strong>{r.g}</strong> ({r.min}–{max})
              </span>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-3 text-center sticky-col-1 bg-slate-900 border-r border-slate-800">
                  №
                </th>
                <th className="p-3 min-w-[200px] sticky-col-2 bg-slate-900 border-r border-slate-800">
                  ПІБ Студента
                </th>
                {journalTopics.map((t) => (
                  <th
                    key={t.id}
                    className={`p-3 min-w-[130px] border-r border-slate-800 text-center group transition-colors ${
                      focusedTopicId === t.id ? "bg-blue-950" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-amber-300 font-bold">
                      <span>{t.date}</span>
                      <button
                        type="button"
                        onClick={() => deleteTopic(t.id)}
                        title="Вилучити тему"
                        className="opacity-60 hover:opacity-100 text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-200 font-medium truncate max-w-[130px] mt-0.5">
                      {t.title}
                    </div>
                  </th>
                ))}
                <th className="p-3 text-center min-w-[130px] bg-slate-950 font-bold">
                  Підсумок / Тренд
                </th>
              </tr>
            </thead>
            <tbody
              key={`${state.selectedGroup}-${activeJournal?.id ?? ""}-${riskFilter}`}
              className="subtab-fade-in divide-y divide-slate-200 dark:divide-slate-800"
            >
              {students.length === 0 ? (
                <tr>
                  <td
                    colSpan={journalTopics.length + 3}
                    className="p-8 text-center text-slate-400"
                  >
                    У групі немає студентів за вибраним фільтром.
                  </td>
                </tr>
              ) : (
                students.map((st, idx) => {
                  const meta = studentAnalyticsMap.get(st.id);
                  const avg = meta?.avg ?? 0;
                  const count = meta?.count ?? 0;
                  const pts = meta?.points ?? [];
                  return (
                    <tr
                      key={st.id}
                      className="academic-row hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="p-3 text-center font-bold text-slate-400 sticky-col-1 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="p-3 sticky-col-2 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-slate-900 dark:text-white">{st.name}</div>
                          {meta?.isRisk && (
                            <span
                              title="Потребує уваги"
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>Ризик</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">{st.book}</div>
                      </td>
                      {journalTopics.map((t) => {
                        const val = st.scores[t.id];
                        return (
                          <td
                            key={t.id}
                            className={`p-2 text-center border-r border-slate-200 dark:border-slate-800 ${
                              focusedTopicId === t.id ? "bg-blue-50/50 dark:bg-blue-950/25" : ""
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => openGradeDialog(st, t.id, t.title)}
                              className={`min-w-[44px] px-2.5 py-1 rounded-lg font-bold tabular-nums transition-transform hover:scale-105 ${getScoreTone(
                                val
                              )}`}
                            >
                              {formatScoreValue(val, scale)}
                            </button>
                          </td>
                        );
                      })}
                      <td className="p-3 text-center font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {count > 0 ? (
                          <div className="flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1.5">
                              <span>{scale === "5" ? toFiveScale(avg) : avg}</span>
                              {pts.length >= 2 && (
                                <svg
                                  width="44"
                                  height="14"
                                  viewBox="0 0 44 14"
                                  aria-hidden="true"
                                  className="shrink-0"
                                >
                                  <polyline
                                    fill="none"
                                    stroke={avg >= 82 ? "#059669" : avg >= 60 ? "#1d4ed8" : "#dc2626"}
                                    strokeWidth="1.75"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    points={pts
                                      .map((p, i) => {
                                        const x = 2 + (i / (pts.length - 1)) * 40;
                                        const y = 12 - ((Math.max(40, Math.min(100, p)) - 40) / 60) * 10;
                                        return `${x},${y}`;
                                      })
                                      .join(" ")}
                                  />
                                </svg>
                              )}
                            </div>
                            <div className="text-[10px] font-normal text-slate-400">
                              {scale === "5" ? `${avg}/100` : `${toFiveScale(avg)} (5-бал.)`}
                            </div>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {students.length > 0 && journalTopics.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100 dark:bg-slate-800/80 border-t-2 border-slate-300 dark:border-slate-700 font-bold text-xs">
                  <td className="p-3 sticky-col-1 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700" />
                  <td className="p-3 sticky-col-2 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                    Середній бал по темі
                  </td>
                  {journalTopics.map((t) => {
                    let sum = 0;
                    let cnt = 0;
                    students.forEach((st) => {
                      const v = st.scores[t.id];
                      if (typeof v === "number") {
                        sum += v;
                        cnt++;
                      }
                    });
                    const colAvg = cnt > 0 ? Math.round(sum / cnt) : null;
                    return (
                      <td
                        key={t.id}
                        className="p-3 text-center border-r border-slate-200 dark:border-slate-700 tabular-nums text-blue-700 dark:text-blue-400"
                      >
                        {colAvg !== null
                          ? scale === "5"
                            ? `${toFiveScale(colAvg)} (${colAvg})`
                            : colAvg
                          : "—"}
                      </td>
                    );
                  })}
                  <td className="p-3 text-center tabular-nums text-emerald-700 dark:text-emerald-400">
                    {groupSummary.groupAvg || "—"}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Edit Grade Modal */}
      {editingCell && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setEditingCell(null)}
        >
          <form
            onSubmit={handleSaveGrade}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-sm w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-blue-700 dark:text-blue-400 text-sm">
                Оцінювання студента
              </h3>
              <button type="button" onClick={() => setEditingCell(null)}>
                <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
              </button>
            </div>
            <div>
              <div className="font-bold text-base">{editingCell.student.name}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {editingCell.topicTitle}
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                {scale === "5" ? "Оцінка (2–5) або Н/Б:" : "Бал (0–100) або Н/Б:"}
              </label>
              <input
                autoFocus
                type="text"
                value={gradeInput}
                onChange={(e) => setGradeInput(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-center text-lg font-bold text-blue-700 dark:text-blue-300 tabular-nums"
              />
              <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                {(scale === "5"
                  ? ["5", "4", "3", "2", "Н/Б"]
                  : ["100", "90", "82", "74", "60", "Н/Б"]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGradeInput(preset)}
                    className="flex-1 min-w-[42px] py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 tabular-nums"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {gradeHint && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{gradeHint}</p>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
              >
                Зберегти
              </button>
              <button
                type="button"
                onClick={() => saveGrade(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                title="Зберегти і перейти до наступного студента в списку"
              >
                <span>І наступний</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Topic Modal */}
      {topicModal && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setTopicModal(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTopicTitle.trim()) return;
              addTopic({
                title: newTopicTitle.trim(),
                type: newTopicType,
                date: newTopicDate.trim() || getTodayDdMm(),
                subject: activeJournal?.subject,
                addToJournal: true,
              });
              setTopicModal(false);
            }}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
              Додати тему в журнал
            </h3>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Назва теми / роботи
              </label>
              <input
                required
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                placeholder="Напр.: Лабораторна 2. CSS Grid"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Тип заняття
                </label>
                <select
                  value={newTopicType}
                  onChange={(e) => setNewTopicType(e.target.value as MaterialType)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="lab">Лабораторна</option>
                  <option value="lecture">Лекція</option>
                  <option value="exam">МКР / Залік</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Дата
                </label>
                <input
                  value={newTopicDate}
                  onChange={(e) => setNewTopicDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTopicModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Додати
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Batch Grade Modal */}
      {batchModal && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setBatchModal(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!batchTopicId) return;
              const parsed = parseGradeInput(batchValue, scale);
              if (parsed.error || parsed.value === undefined) {
                showToast(parsed.error || "Некоректний бал", "error");
                return;
              }
              batchGradeGroup(state.selectedGroup, batchTopicId, parsed.value);
              setBatchModal(false);
            }}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
              Масове оцінювання групи
            </h3>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Тема
              </label>
              <select
                value={batchTopicId}
                onChange={(e) => setBatchTopicId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              >
                {journalTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {scale === "5" ? "Оцінка (2–5)" : "Бал (0–100)"}
              </label>
              <input
                value={batchValue}
                onChange={(e) => setBatchValue(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white font-bold tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBatchModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold"
              >
                Застосувати
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Group Modal */}
      {groupModal && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setGroupModal(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const names = newGroupStudents
                .split(/\r?\n/)
                .map((x) => x.trim())
                .filter(Boolean);
              if (addGroup(newGroupCode, newGroupDesc, names)) {
                setGroupModal(false);
                setNewGroupCode("");
                setNewGroupDesc("");
                setNewGroupStudents("");
              }
            }}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
              Створити нову групу
            </h3>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Код групи
              </label>
              <input
                required
                value={newGroupCode}
                onChange={(e) => setNewGroupCode(e.target.value)}
                placeholder="Напр.: К-32"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Спеціальність / опис
              </label>
              <input
                value={newGroupDesc}
                onChange={(e) => setNewGroupDesc(e.target.value)}
                placeholder="Інженерія ПЗ · 3 курс"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Студенти (по одному ПІБ у рядку)
              </label>
              <textarea
                rows={4}
                value={newGroupStudents}
                onChange={(e) => setNewGroupStudents(e.target.value)}
                placeholder="Іваненко Іван Іванович"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGroupModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Створити
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Students Modal */}
      {studentModal && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setStudentModal(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const names = addStudentNames
                .split(/\r?\n/)
                .map((x) => x.trim())
                .filter(Boolean);
              addStudents(addStudentGroup, names);
              setStudentModal(false);
              setAddStudentNames("");
            }}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
              Додати студентів
            </h3>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Група
              </label>
              <select
                value={addStudentGroup}
                onChange={(e) => setAddStudentGroup(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              >
                {state.groups.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Список ПІБ (по одному в рядку)
              </label>
              <textarea
                required
                rows={5}
                value={addStudentNames}
                onChange={(e) => setAddStudentNames(e.target.value)}
                placeholder="Петренко Марія Олегівна"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStudentModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Додати
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Journal Modal */}
      {journalModal && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setJournalModal(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (addJournal(newJournalSubj, newJournalGroup)) {
                setJournalModal(false);
                setNewJournalSubj("");
              }
            }}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
              Створити новий журнал
            </h3>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Назва дисципліни
              </label>
              <input
                required
                value={newJournalSubj}
                onChange={(e) => setNewJournalSubj(e.target.value)}
                placeholder="Напр.: Організація баз даних та знань"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {DISCIPLINES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setNewJournalSubj(d.title)}
                    className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px]"
                  >
                    {d.title}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Група
              </label>
              <select
                value={newJournalGroup}
                onChange={(e) => setNewJournalGroup(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              >
                {state.groups.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setJournalModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Створити
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
