import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Check,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { DISCIPLINES, getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import type { DocAttachment, NormativeDoc } from "../types";
import {
  createBlobUrlFromDataUrl,
  deleteDocAttachmentBlob,
  formatFileSize,
  getEmbedUrl,
  loadDocAttachmentBlob,
  readFileAsDataUrl,
  saveDocAttachmentBlob,
} from "../utils/mediaDb";

const DOC_TYPES = [
  "Робоча програма",
  "Силабус",
  "Методичні вказівки",
  "Лабораторний практикум",
  "Критерії оцінювання",
  "Паспорт кабінету",
  "Комплект матеріалів",
];

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB per attachment (stored in IndexedDB)

function getAttachmentKindIcon(att: DocAttachment) {
  if (att.kind === "link") {
    return <Link2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />;
  }
  const mime = (att.mimeType || "").toLowerCase();
  const lower = att.name.toLowerCase();
  if (mime.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)$/.test(lower)) {
    return <ImageIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />;
  }
  if (mime.includes("spreadsheet") || /\.(xlsx?|csv|ods)$/.test(lower)) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />;
  }
  if (mime.includes("zip") || mime.includes("archive") || /\.(zip|rar|7z|tar|gz)$/.test(lower)) {
    return <Archive className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />;
  }
  if (/\.(html?|css|js|ts|sql|json|md)$/.test(lower)) {
    return <FileCode2 className="w-4 h-4 text-indigo-700 dark:text-indigo-400 shrink-0" />;
  }
  return <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />;
}

function isPreviewableAttachment(att: DocAttachment): boolean {
  if (att.kind === "link") {
    return Boolean(getEmbedUrl(att.url || "")) || /\.(png|jpe?g|webp|gif|pdf)(\?|$)/i.test(att.url || "");
  }
  const mime = (att.mimeType || "").toLowerCase();
  const lower = att.name.toLowerCase();
  return (
    mime.startsWith("image/") ||
    mime === "application/pdf" ||
    mime.startsWith("text/") ||
    /\.(pdf|png|jpe?g|webp|gif|txt|md|csv|json|sql|html?|css|js)$/.test(lower)
  );
}

function decodeTextFromDataUrl(dataUrl: string): string {
  try {
    const [, base64] = dataUrl.split(",");
    if (!base64) return "";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return "Не вдалося відобразити текстовий вміст файлу.";
  }
}

interface PreviewState {
  att: DocAttachment;
  blobUrl?: string;
  embedUrl?: string;
  textContent?: string;
  mode: "image" | "pdf" | "text" | "embed";
}

export const PlansView: React.FC = () => {
  const { state, updateState, showToast } = usePortal();
  const isTeacher = state.currentUser?.role === "teacher";
  const activeTeacher = resolveActiveTeacherProfile(state);

  const [query, setQuery] = useState("");
  const [selectedDisc, setSelectedDisc] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [sortBy, setSortBy] = useState<"pinned" | "attachments" | "alpha">("pinned");

  // Composer / Editor state
  const [formOpen, setFormOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [discipline, setDiscipline] = useState(
    activeTeacher.disciplines[0] || DISCIPLINES[0].title
  );
  const [group, setGroup] = useState("Спеціальність 121 ПЗ");
  const [type, setType] = useState("Робоча програма");
  const [creditsEcts, setCreditsEcts] = useState("");
  const [hoursTotal, setHoursTotal] = useState("");
  const [summary, setSummary] = useState("");
  const [draftAttachments, setDraftAttachments] = useState<DocAttachment[]>([]);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [busyFiles, setBusyFiles] = useState(false);

  // Quick inline attachment on existing card
  const [quickAttachTargetId, setQuickAttachTargetId] = useState<string | null>(null);
  const [quickLinkDocId, setQuickLinkDocId] = useState<string | null>(null);
  const [quickLinkName, setQuickLinkName] = useState("");
  const [quickLinkUrl, setQuickLinkUrl] = useState("");

  // Preview Modal
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const composerFileInputRef = useRef<HTMLInputElement>(null);
  const quickCardFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (preview?.blobUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(preview.blobUrl);
      }
    };
  }, [preview]);

  const disciplineOptions = useMemo(() => {
    const set = new Set<string>();
    DISCIPLINES.forEach((d) => set.add(d.title));
    activeTeacher.disciplines.forEach((d) => set.add(d));
    state.docs.forEach((d) => {
      if (d.discipline) set.add(d.discipline);
    });
    return Array.from(set);
  }, [activeTeacher.disciplines, state.docs]);

  const typeOptions = useMemo(() => {
    const set = new Set<string>();
    state.docs.forEach((d) => {
      if (d.type) set.add(d.type);
    });
    return Array.from(set);
  }, [state.docs]);

  const kpiStats = useMemo(() => {
    const docsCount = state.docs.length;
    const totalAttachments = state.docs.reduce(
      (acc, d) => acc + (d.attachments?.length ?? 0),
      0
    );
    const discCount = new Set(state.docs.map((d) => d.discipline).filter(Boolean)).size;
    const totalHours = state.docs.reduce((acc, d) => acc + (d.hoursTotal || 0), 0);
    const totalCredits = state.docs.reduce((acc, d) => acc + (d.creditsEcts || 0), 0);
    return { docsCount, totalAttachments, discCount, totalHours, totalCredits };
  }, [state.docs]);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.docs.filter((d) => {
      if (selectedDisc !== "all" && d.discipline !== selectedDisc) return false;
      if (selectedType !== "all" && d.type !== selectedType) return false;
      if (!q) return true;
      const inAttachments = (d.attachments ?? []).some((a) =>
        a.name.toLowerCase().includes(q)
      );
      return (
        d.title.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q) ||
        d.discipline.toLowerCase().includes(q) ||
        d.group.toLowerCase().includes(q) ||
        inAttachments
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "alpha") return a.title.localeCompare(b.title, "uk");
      if (sortBy === "attachments") {
        const diff = (b.attachments?.length ?? 0) - (a.attachments?.length ?? 0);
        if (diff !== 0) return diff;
      }
      // pinned first
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return 0;
    });
  }, [state.docs, query, selectedDisc, selectedType, sortBy]);

  const resetComposer = () => {
    setEditingDocId(null);
    setTitle("");
    setDiscipline(activeTeacher.disciplines[0] || DISCIPLINES[0].title);
    setGroup("Спеціальність 121 ПЗ");
    setType("Робоча програма");
    setCreditsEcts("");
    setHoursTotal("");
    setSummary("");
    setDraftAttachments([]);
    setLinkTitle("");
    setLinkUrl("");
    setFormOpen(false);
  };

  const openCreateComposer = () => {
    setEditingDocId(null);
    setTitle("");
    setDiscipline(activeTeacher.disciplines[0] || DISCIPLINES[0].title);
    setGroup("Спеціальність 121 ПЗ");
    setType("Робоча програма");
    setCreditsEcts("");
    setHoursTotal("");
    setSummary("");
    setDraftAttachments([]);
    setLinkTitle("");
    setLinkUrl("");
    setFormOpen(true);
  };

  const openEditComposer = (doc: NormativeDoc) => {
    setEditingDocId(doc.id);
    setTitle(doc.title);
    setDiscipline(doc.discipline);
    setGroup(doc.group);
    setType(doc.type);
    setCreditsEcts(doc.creditsEcts ? String(doc.creditsEcts) : "");
    setHoursTotal(doc.hoursTotal ? String(doc.hoursTotal) : "");
    setSummary(doc.summary);
    setDraftAttachments([...(doc.attachments ?? [])]);
    setLinkTitle("");
    setLinkUrl("");
    setFormOpen(true);
  };

  const processFilesToAttachments = async (files: FileList | File[]): Promise<DocAttachment[]> => {
    const arr = Array.from(files);
    if (arr.length === 0) return [];
    setBusyFiles(true);
    const created: DocAttachment[] = [];
    try {
      for (const file of arr) {
        if (file.size > MAX_FILE_BYTES) {
          showToast(`Файл «${file.name}» перевищує 20 МБ і не був доданий`, "error");
          continue;
        }
        const dataUrl = await readFileAsDataUrl(file);
        const attId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        await saveDocAttachmentBlob(attId, dataUrl);
        created.push({
          id: attId,
          name: file.name,
          kind: "file",
          mimeType: file.type || "application/octet-stream",
          sizeLabel: formatFileSize(file.size),
          storedInIdb: true,
          addedAt: new Date().toLocaleDateString("uk-UA"),
        });
      }
      return created;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Помилка збереження файлу", "error");
      return created;
    } finally {
      setBusyFiles(false);
    }
  };

  const handleComposerFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added = await processFilesToAttachments(files);
    if (added.length > 0) {
      setDraftAttachments((prev) => [...prev, ...added]);
      showToast(`Додано файлів: ${added.length}`, "success");
    }
  };

  const handleAddComposerLink = () => {
    const rawUrl = linkUrl.trim();
    if (!rawUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let displayName = linkTitle.trim();
    if (!displayName) {
      try {
        displayName = new URL(normalizedUrl).hostname.replace(/^www\./, "");
      } catch {
        displayName = normalizedUrl;
      }
    }
    const newAtt: DocAttachment = {
      id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: displayName,
      kind: "link",
      sizeLabel: "Посилання",
      url: normalizedUrl,
      addedAt: new Date().toLocaleDateString("uk-UA"),
    };
    setDraftAttachments((prev) => [...prev, newAtt]);
    setLinkTitle("");
    setLinkUrl("");
  };

  const handleRemoveDraftAttachment = (att: DocAttachment) => {
    setDraftAttachments((prev) => prev.filter((a) => a.id !== att.id));
    if (att.storedInIdb) {
      void deleteDocAttachmentBlob(att.id);
    }
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const totalSizeLabel =
      draftAttachments.length > 0
        ? `${draftAttachments.length} ${draftAttachments.length === 1 ? "вкладення" : draftAttachments.length < 5 ? "вкладення" : "вкладень"}`
        : "Без файлів";

    const parsedCredits = Number(creditsEcts.replace(",", "."));
    const parsedHours = Number(hoursTotal);

    if (editingDocId) {
      updateState((prev) => ({
        ...prev,
        docs: prev.docs.map((d) =>
          d.id === editingDocId
            ? {
                ...d,
                title: title.trim(),
                discipline: discipline.trim() || "Загальна підготовка",
                group: group.trim() || "Спеціальність 121 ПЗ",
                type: type.trim() || "Методичні вказівки",
                size: draftAttachments.length > 0 ? totalSizeLabel : d.size,
                summary: summary.trim() || "Затверджений документ освітнього процесу.",
                author: getShortTeacherName(activeTeacher.name),
                creditsEcts: Number.isFinite(parsedCredits) && parsedCredits > 0 ? parsedCredits : undefined,
                hoursTotal: Number.isFinite(parsedHours) && parsedHours > 0 ? Math.round(parsedHours) : undefined,
                attachments: draftAttachments,
              }
            : d
        ),
      }));
      showToast("Документ і вкладення оновлено", "success");
    } else {
      const newDoc: NormativeDoc = {
        id: `doc-${Date.now()}`,
        title: title.trim(),
        discipline: discipline.trim() || "Загальна підготовка",
        group: group.trim() || "Спеціальність 121 ПЗ",
        type: type.trim() || "Методичні вказівки",
        size: totalSizeLabel,
        date: new Date().toLocaleDateString("uk-UA"),
        summary: summary.trim() || "Затверджений документ освітнього процесу.",
        author: getShortTeacherName(activeTeacher.name),
        creditsEcts: Number.isFinite(parsedCredits) && parsedCredits > 0 ? parsedCredits : undefined,
        hoursTotal: Number.isFinite(parsedHours) && parsedHours > 0 ? Math.round(parsedHours) : undefined,
        pinned: false,
        attachments: draftAttachments,
      };
      updateState((prev) => ({
        ...prev,
        docs: [newDoc, ...prev.docs],
      }));
      showToast("Документ із вкладеннями додано", "success");
    }

    resetComposer();
  };

  // Direct attach to existing card
  const triggerQuickCardUpload = (docId: string) => {
    setQuickAttachTargetId(docId);
    setTimeout(() => quickCardFileInputRef.current?.click(), 10);
  };

  const handleQuickCardFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    const targetId = quickAttachTargetId;
    e.target.value = "";
    if (!files || files.length === 0 || !targetId) return;
    const added = await processFilesToAttachments(files);
    if (added.length === 0) return;

    updateState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => {
        if (d.id !== targetId) return d;
        const nextAtts = [...(d.attachments ?? []), ...added];
        return {
          ...d,
          attachments: nextAtts,
          size: `${nextAtts.length} вкл.`,
        };
      }),
    }));
    showToast(`Прикріплено файлів до документа: ${added.length}`, "success");
  };

  const handleQuickAddLink = (docId: string) => {
    const rawUrl = quickLinkUrl.trim();
    if (!rawUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let displayName = quickLinkName.trim();
    if (!displayName) {
      try {
        displayName = new URL(normalizedUrl).hostname.replace(/^www\./, "");
      } catch {
        displayName = normalizedUrl;
      }
    }
    const att: DocAttachment = {
      id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: displayName,
      kind: "link",
      sizeLabel: "Посилання",
      url: normalizedUrl,
      addedAt: new Date().toLocaleDateString("uk-UA"),
    };
    updateState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => {
        if (d.id !== docId) return d;
        const nextAtts = [...(d.attachments ?? []), att];
        return {
          ...d,
          attachments: nextAtts,
          size: `${nextAtts.length} вкл.`,
        };
      }),
    }));
    setQuickLinkDocId(null);
    setQuickLinkName("");
    setQuickLinkUrl("");
    showToast("Посилання на матеріал додано", "success");
  };

  const removeAttachmentFromDoc = (docId: string, att: DocAttachment) => {
    updateState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => {
        if (d.id !== docId) return d;
        const nextAtts = (d.attachments ?? []).filter((x) => x.id !== att.id);
        return {
          ...d,
          attachments: nextAtts,
          size: nextAtts.length > 0 ? `${nextAtts.length} вкл.` : d.size,
        };
      }),
    }));
    if (att.storedInIdb) {
      void deleteDocAttachmentBlob(att.id);
    }
    showToast("Вкладення видалено", "info");
  };

  const togglePinDoc = (docId: string) => {
    updateState((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => (d.id === docId ? { ...d, pinned: !d.pinned } : d)),
    }));
  };

  const deleteDoc = (doc: NormativeDoc) => {
    (doc.attachments ?? []).forEach((att) => {
      if (att.storedInIdb) void deleteDocAttachmentBlob(att.id);
    });
    updateState((prev) => ({
      ...prev,
      docs: prev.docs.filter((d) => d.id !== doc.id),
    }));
    showToast("Документ видалено", "info");
  };

  const handleDownloadAttachment = async (att: DocAttachment) => {
    if (att.kind === "file" && att.storedInIdb) {
      const dataUrl = await loadDocAttachmentBlob(att.id);
      if (!dataUrl) {
        showToast("Файл не знайдено у локальному сховищі браузера", "error");
        return;
      }
      const blobUrl = createBlobUrlFromDataUrl(dataUrl);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = att.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    }
  };

  const handlePreviewAttachment = async (att: DocAttachment) => {
    if (att.kind === "link" && att.url) {
      const embed = getEmbedUrl(att.url);
      if (embed) {
        setPreview({ att, embedUrl: embed, mode: "embed" });
        return;
      }
      if (/\.(png|jpe?g|webp|gif)(\?|$)/i.test(att.url)) {
        setPreview({ att, blobUrl: att.url, mode: "image" });
        return;
      }
      setPreview({ att, embedUrl: att.url, mode: "embed" });
      return;
    }

    setPreviewLoading(true);
    try {
      const dataUrl = await loadDocAttachmentBlob(att.id);
      if (!dataUrl) {
        showToast("Файл не знайдено у локальному сховищі браузера", "error");
        return;
      }
      const mime = (att.mimeType || "").toLowerCase();
      const lower = att.name.toLowerCase();
      if (mime.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)$/.test(lower)) {
        setPreview({ att, blobUrl: createBlobUrlFromDataUrl(dataUrl), mode: "image" });
      } else if (mime === "application/pdf" || lower.endsWith(".pdf")) {
        setPreview({ att, blobUrl: createBlobUrlFromDataUrl(dataUrl), mode: "pdf" });
      } else {
        setPreview({
          att,
          blobUrl: createBlobUrlFromDataUrl(dataUrl),
          textContent: decodeTextFromDataUrl(dataUrl),
          mode: "text",
        });
      }
    } finally {
      setPreviewLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={quickCardFileInputRef}
        type="file"
        multiple
        onChange={handleQuickCardFiles}
        className="hidden"
      />

      {/* Editorial Header + KPI Strip */}
      <section className="no-print academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              {activeTeacher.location} · Відповідальний викладач: {getShortTeacherName(activeTeacher.name)}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <FileText className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>Навчально-методичні комплекси та плани</span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Робочі програми дисциплін, силабуси, методичні вказівки, паспорти кабінетів і прикріплені файли матеріалів.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Друк переліку</span>
            </button>
            {isTeacher && (
              <button
                type="button"
                onClick={() => (formOpen ? resetComposer() : openCreateComposer())}
                className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                {formOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{formOpen ? "Закрити форму" : "Додати документ і вкладення"}</span>
              </button>
            )}
          </div>
        </div>

        {/* 4-Column KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/50 px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Документів у базі
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {kpiStats.docsCount}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/50 px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Прикріплених файлів і посилань
            </div>
            <div className="text-xl font-bold text-blue-700 dark:text-amber-300 tabular-nums mt-0.5">
              {kpiStats.totalAttachments}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/50 px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Дисциплін охоплено
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {kpiStats.discCount}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/50 px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Навантаження у планах
            </div>
            <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
              {kpiStats.totalCredits > 0 ? `${kpiStats.totalCredits} ECTS · ${kpiStats.totalHours} год` : "—"}
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук за назвою документа, описом або назвою прикріпленого файлу…"
              className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-950 pl-10 pr-3 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <select
            value={selectedDisc}
            onChange={(e) => setSelectedDisc(e.target.value)}
            aria-label="Фільтр за дисципліною"
            className="rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="all">Усі дисципліни</option>
            {disciplineOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "pinned" | "attachments" | "alpha")}
            aria-label="Сортування документів"
            className="rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="pinned">Спочатку закріплені</option>
            <option value="attachments">За кількістю вкладень</option>
            <option value="alpha">За алфавітом</option>
          </select>
        </div>

        {/* Interactive Type Filter Bar */}
        {typeOptions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedType("all")}
              className={`academic-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                selectedType === "all"
                  ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-amber-300 shadow-xs"
                  : "border-stone-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Усі типи ({state.docs.length})
            </button>
            {typeOptions.map((t) => {
              const cnt = state.docs.filter((d) => d.type === t).length;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedType(t)}
                  className={`academic-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                    selectedType === t
                      ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-amber-300 shadow-xs"
                      : "border-stone-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {t} ({cnt})
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Teacher Document & Attachments Composer / Editor */}
      {formOpen && isTeacher && (
        <form
          onSubmit={handleSaveDoc}
          className="accordion-fade-in no-print rounded-2xl border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {editingDocId ? "Редагування документа та вкладень" : "Новий навчально-методичний документ"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Прикріпіть один або кілька файлів (PDF, DOCX, презентації, зображення, архіви до 20 МБ) та посилання.
              </p>
            </div>
            <button
              type="button"
              onClick={resetComposer}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Закрити форму"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Назва документа *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Наприклад: Силабус курсу «WEB-технології»"
                required
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Дисципліна
              </label>
              <select
                value={disciplineOptions.includes(discipline) ? discipline : "__custom"}
                onChange={(e) => {
                  if (e.target.value !== "__custom") setDiscipline(e.target.value);
                }}
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Тип документа
              </label>
              <input
                type="text"
                list="doc-type-presets"
                value={type}
                onChange={(e) => setType(e.target.value)}
                placeholder="Робоча програма, Силабус…"
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <datalist id="doc-type-presets">
                {DOC_TYPES.map((dt) => (
                  <option key={dt} value={dt} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Спеціальність / аудиторія
              </label>
              <input
                type="text"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="Спеціальність 121 ПЗ"
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Кредити ECTS (необов’язково)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={creditsEcts}
                onChange={(e) => setCreditsEcts(e.target.value)}
                placeholder="Наприклад: 4"
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Годин у плані (необов’язково)
              </label>
              <input
                type="number"
                min="0"
                max="1200"
                value={hoursTotal}
                onChange={(e) => setHoursTotal(e.target.value)}
                placeholder="Наприклад: 120"
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Анотація та зміст документа
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Короткий опис змісту, тем, практичних або критеріїв оцінювання…"
              className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          {/* Drag & Drop File + Link Attachments Zone */}
          <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/60 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Paperclip className="w-4 h-4 text-blue-700 dark:text-amber-300" />
                <span>Вкладення матеріалів ({draftAttachments.length})</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Підтримуються PDF, DOCX, PPTX, XLSX, TXT, ZIP, зображення (до 20 МБ)
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                void handleComposerFiles(e.dataTransfer.files);
              }}
              onClick={() => composerFileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                dragActive
                  ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40"
                  : "border-stone-300 dark:border-slate-700 hover:border-blue-500 bg-white dark:bg-slate-900"
              }`}
            >
              <input
                ref={composerFileInputRef}
                type="file"
                multiple
                onChange={(e) => {
                  void handleComposerFiles(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-blue-700 dark:text-amber-300 mx-auto mb-2" />
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {busyFiles
                  ? "Завантаження файлів…"
                  : "Перетягніть файли сюди або натисніть для вибору"}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Файли зберігаються безпосередньо в порталі з миттєвим переглядом і завантаженням
              </div>
            </div>

            {/* External Link Attach Row */}
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2 text-xs">
              <input
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Назва посилання (необов’язково)"
                className="rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddComposerLink();
                  }
                }}
                placeholder="https://drive.google.com/… або посилання на матеріал"
                className="rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddComposerLink}
                className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span>Додати посилання</span>
              </button>
            </div>

            {draftAttachments.length > 0 && (
              <div className="space-y-1.5">
                {draftAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {getAttachmentKindIcon(att)}
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {att.name}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {att.sizeLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveDraftAttachment(att)}
                      aria-label={`Видалити ${att.name}`}
                      className="text-slate-400 hover:text-rose-600 p-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetComposer}
              className="px-4 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={busyFiles}
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>{editingDocId ? "Оновити документ" : "Зберегти документ"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Documents Grid */}
      {filteredDocs.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Документів за вибраними фільтрами не знайдено
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Спробуйте змінити пошуковий запит або скинути фільтр дисципліни.
          </p>
        </div>
      ) : (
        <div
          key={`${selectedDisc}-${selectedType}-${sortBy}`}
          className="subtab-fade-in stagger-grid printable-area grid grid-cols-1 lg:grid-cols-2 gap-5"
        >
          {filteredDocs.map((doc) => {
            const attachments = doc.attachments ?? [];
            const isQuickLinkOpen = quickLinkDocId === doc.id;
            return (
              <article
                key={doc.id}
                className={`academic-card rounded-2xl border bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4 ${
                  doc.pinned
                    ? "border-blue-300 dark:border-amber-500/40"
                    : "border-stone-200 dark:border-slate-800"
                }`}
              >
                <div className="space-y-3">
                  {/* Top Meta & Teacher Controls */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs font-bold text-blue-700 dark:text-blue-400 leading-snug">
                      <span>
                        {doc.type} · {doc.discipline}
                      </span>
                      {(doc.creditsEcts || doc.hoursTotal) && (
                        <span className="text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
                          {" · "}
                          {doc.creditsEcts ? `${doc.creditsEcts} ECTS` : ""}
                          {doc.creditsEcts && doc.hoursTotal ? " / " : ""}
                          {doc.hoursTotal ? `${doc.hoursTotal} год` : ""}
                        </span>
                      )}
                    </div>

                    {isTeacher && (
                      <div className="no-print flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => togglePinDoc(doc.id)}
                          title={doc.pinned ? "Відкріпити" : "Закріпити вгорі"}
                          aria-label={doc.pinned ? "Відкріпити" : "Закріпити вгорі"}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            doc.pinned
                              ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-300"
                              : "border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditComposer(doc)}
                          title="Редагувати документ"
                          aria-label="Редагувати документ"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-700 dark:hover:text-amber-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDoc(doc)}
                          title="Видалити документ"
                          aria-label="Видалити документ"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {doc.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {doc.summary}
                    </p>
                  </div>

                  {/* Attachments Shelf */}
                  <div className="pt-2 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Прикріплені матеріали ({attachments.length})</span>
                      </span>

                      {isTeacher && (
                        <div className="no-print flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyFiles}
                            onClick={() => triggerQuickCardUpload(doc.id)}
                            className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 hover:border-blue-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 whitespace-nowrap"
                          >
                            <Upload className="w-3 h-3 text-blue-700 dark:text-amber-300" />
                            <span>Файл</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQuickLinkDocId(isQuickLinkOpen ? null : doc.id);
                              setQuickLinkName("");
                              setQuickLinkUrl("");
                            }}
                            className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 hover:border-blue-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 whitespace-nowrap"
                          >
                            <Link2 className="w-3 h-3 text-blue-700 dark:text-blue-400" />
                            <span>Посилання</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {isQuickLinkOpen && isTeacher && (
                      <div className="accordion-fade-in no-print rounded-xl border border-blue-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 p-2.5 space-y-2 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={quickLinkName}
                            onChange={(e) => setQuickLinkName(e.target.value)}
                            placeholder="Назва матеріалу…"
                            className="rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={quickLinkUrl}
                            onChange={(e) => setQuickLinkUrl(e.target.value)}
                            placeholder="https://…"
                            className="rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setQuickLinkDocId(null)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-500"
                          >
                            Скасувати
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAddLink(doc.id)}
                            className="academic-btn px-3 py-1 rounded-lg bg-blue-700 text-white text-[11px] font-bold"
                          >
                            Додати
                          </button>
                        </div>
                      </div>
                    )}

                    {attachments.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-stone-200 dark:border-slate-800 px-3 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {isTeacher
                          ? "Поки немає прикріплених файлів. Натисніть «+ Файл» або «Посилання», щоб додати матеріали."
                          : "Викладач ще не прикріпив файлів до цього документа."}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {attachments.map((att) => {
                          const canPreview = isPreviewableAttachment(att);
                          return (
                            <div
                              key={att.id}
                              className="academic-row flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/60 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {getAttachmentKindIcon(att)}
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 dark:text-white truncate">
                                    {att.name}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    {att.sizeLabel} · {att.addedAt}
                                  </div>
                                </div>
                              </div>

                              <div className="no-print flex items-center gap-1 shrink-0">
                                {canPreview && (
                                  <button
                                    type="button"
                                    disabled={previewLoading}
                                    onClick={() => void handlePreviewAttachment(att)}
                                    title="Переглянути в порталі"
                                    className="px-2 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 whitespace-nowrap"
                                  >
                                    <Eye className="w-3 h-3 text-blue-700 dark:text-blue-400" />
                                    <span className="hidden sm:inline">Перегляд</span>
                                  </button>
                                )}

                                {att.kind === "file" ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleDownloadAttachment(att)}
                                    title="Завантажити файл"
                                    className="px-2 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-600 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 whitespace-nowrap"
                                  >
                                    <Download className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                                    <span className="hidden sm:inline">Скачати</span>
                                  </button>
                                ) : att.url ? (
                                  <a
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 text-[11px] font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1 whitespace-nowrap"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span className="hidden sm:inline">Відкрити</span>
                                  </a>
                                ) : null}

                                {isTeacher && (
                                  <button
                                    type="button"
                                    onClick={() => removeAttachmentFromDoc(doc.id, att)}
                                    title="Видалити вкладення"
                                    aria-label={`Видалити ${att.name}`}
                                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {doc.group}
                    {doc.author ? ` · ${doc.author}` : ""}
                  </span>
                  <span>
                    {doc.date} · {attachments.length > 0 ? `${attachments.length} вкл.` : doc.size}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Attachment Preview Modal */}
      {preview && (
        <div
          className="backdrop-fade-in no-print fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreview(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`Перегляд: ${preview.att.name}`}
        >
          <div className="modal-fade-in bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                {getAttachmentKindIcon(preview.att)}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {preview.att.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {preview.att.sizeLabel} · {preview.att.addedAt}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {preview.att.kind === "file" ? (
                  <button
                    type="button"
                    onClick={() => void handleDownloadAttachment(preview.att)}
                    className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Завантажити</span>
                  </button>
                ) : preview.att.url ? (
                  <a
                    href={preview.att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>У новій вкладці</span>
                  </a>
                ) : null}

                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  aria-label="Закрити перегляд"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-stone-50 dark:bg-slate-950 flex items-center justify-center">
              {preview.mode === "image" && preview.blobUrl && (
                <img
                  src={preview.blobUrl}
                  alt={preview.att.name}
                  className="max-w-full max-h-[70vh] rounded-xl object-contain"
                />
              )}
              {preview.mode === "pdf" && preview.blobUrl && (
                <iframe
                  src={preview.blobUrl}
                  title={preview.att.name}
                  className="w-full h-[70vh] rounded-xl border border-stone-200 dark:border-slate-800 bg-white"
                />
              )}
              {preview.mode === "embed" && preview.embedUrl && (
                <iframe
                  src={preview.embedUrl}
                  title={preview.att.name}
                  className="w-full h-[70vh] rounded-xl border border-stone-200 dark:border-slate-800 bg-white"
                  allowFullScreen
                />
              )}
              {preview.mode === "text" && (
                <pre className="w-full max-h-[70vh] overflow-auto rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {preview.textContent}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
