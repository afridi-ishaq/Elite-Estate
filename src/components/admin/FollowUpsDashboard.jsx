"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ExternalLink,
  LoaderCircle,
  MessageCircle,
  Phone,
  Plus,
  Search,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const LOCALE = "en-PK";

const statusStyles = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
};

const reminderStyles = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  SENDING: "bg-blue-50 text-blue-700 ring-blue-200",
  SENT: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  FAILED: "bg-red-50 text-red-700 ring-red-200",
};

const railStyles = {
  OVERDUE: "bg-red-500",
  PENDING: "bg-amber-400",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-slate-300",
};

const dateTabs = [
  { key: "ALL", label: "All" },
  { key: "OVERDUE", label: "Overdue" },
  { key: "TODAY", label: "Due today" },
  { key: "UPCOMING", label: "Upcoming" },
];

const sortOptions = [
  { key: "DUE_ASC", label: "Due date: earliest first" },
  { key: "DUE_DESC", label: "Due date: latest first" },
  { key: "LEAD_ASC", label: "Lead name: A–Z" },
  { key: "STATUS_ASC", label: "Status" },
];

/* ------------------------------------------------------------------ */
/* Date helpers                                                       */
/* ------------------------------------------------------------------ */

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function useTodayBounds() {
  const subscribe = useCallback((onChange) => {
    let timer;
    const schedule = () => {
      const ms = endOfDay(new Date()).getTime() - Date.now() + 1000;
      timer = setTimeout(() => {
        onChange();
        schedule();
      }, Math.max(ms, 1000));
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  const getSnapshot = () => {
    const now = new Date();
    return `${startOfDay(now).getTime()}-${endOfDay(now).getTime()}`;
  };

  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const [start, end] = snapshot.split("-").map(Number);
  return { todayStart: new Date(start), todayEnd: new Date(end) };
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString(LOCALE, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatFullDate(value) {
  return new Date(value).toLocaleDateString(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });

function relativeDue(value) {
  const diff = new Date(value).getTime() - Date.now();
  const abs = Math.abs(diff);
  const minutes = Math.round(abs / 60000);
  const hours = Math.round(abs / 3600000);
  const days = Math.round(abs / 86400000);
  const sign = diff < 0 ? -1 : 1;

  if (minutes < 1) return "Due now";
  if (minutes < 60) return rtf.format(sign * minutes, "minute");
  if (hours < 24) return rtf.format(sign * hours, "hour");
  return rtf.format(sign * days, "day");
}

function initials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

/* ------------------------------------------------------------------ */
/* Toast                                                              */
/* ------------------------------------------------------------------ */

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const push = useCallback((message, tone = "success") => {
    const id = nextId.current++;
    setToasts((current) => [...current, { id, message, tone }]);
    setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  return { toasts, push, dismiss };
}

function ToastViewport({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className={`pointer-events-auto flex items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-lg ring-1 ${
            t.tone === "error"
              ? "bg-red-50 text-red-800 ring-red-200"
              : "bg-emerald-50 text-emerald-800 ring-emerald-200"
          }`}
        >
          {t.tone === "error" ? (
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-70 transition hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-current"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small components                                                   */
/* ------------------------------------------------------------------ */

function StatCard({ label, value, hint, icon: Icon, tone, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group relative w-full rounded-2xl bg-white p-5 text-left shadow-lg shadow-slate-900/5 ring-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
        active ? "ring-[#0F4C5C]" : "ring-slate-200 hover:ring-slate-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{hint}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
          <Icon size={21} />
        </div>
      </div>
    </button>
  );
}

function Avatar({ name, muted }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
        muted ? "bg-slate-100 text-slate-500" : "bg-[#0F4C5C]/10 text-[#0F4C5C]"
      }`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

function Badge({ className = "", children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Grouping                                                           */
/* ------------------------------------------------------------------ */

const groupOrder = [
  "OVERDUE",
  "TODAY",
  "TOMORROW",
  "THIS_WEEK",
  "LATER",
  "DONE",
];

const groupLabels = {
  OVERDUE: "Overdue",
  TODAY: "Today",
  TOMORROW: "Tomorrow",
  THIS_WEEK: "This week",
  LATER: "Later",
  DONE: "Completed & cancelled",
};

function groupFor(item, todayStart, todayEnd) {
  if (item.status !== "PENDING") return "DONE";
  const due = new Date(item.dueAt);
  if (due < todayStart) return "OVERDUE";
  if (due <= todayEnd) return "TODAY";

  const tomorrowEnd = new Date(todayEnd);
  tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);
  if (due <= tomorrowEnd) return "TOMORROW";

  const weekEnd = new Date(todayEnd);
  weekEnd.setDate(weekEnd.getDate() + 7);
  if (due <= weekEnd) return "THIS_WEEK";

  return "LATER";
}

/* ------------------------------------------------------------------ */
/* Main component                                                     */
/* ------------------------------------------------------------------ */

function getLocalDateTimeValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function FollowUpsDashboard({ initialFollowUps }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get("q") ?? "";
  const initialStatus = searchParams.get("status") ?? "ALL";
  const initialDate = searchParams.get("date") ?? "ALL";
  const initialSort = searchParams.get("sort") ?? "DUE_ASC";

  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFilter, setDateFilter] = useState(initialDate);
  const [sortKey, setSortKey] = useState(initialSort);
  const [selected, setSelected] = useState(() => new Set());
  const [bulkWorking, setBulkWorking] = useState(false);

  const [followUps, setFollowUps] = useState(initialFollowUps);
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const [error, setError] = useState("");

    const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [formOptions, setFormOptions] = useState({
    leads: [],
    agents: [],
  });

  const [createForm, setCreateForm] = useState({
    leadId: "",
    agentId: "",
    activityType: "Client Call",
    title: "",
    dueAt: getLocalDateTimeValue(),
    notes: "",
  });

  const { todayStart, todayEnd } = useTodayBounds();
  const { toasts, push: pushToast, dismiss } = useToasts();

  /* Persist filters to the URL */
  useEffect(() => {
    const handle = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (dateFilter !== "ALL") params.set("date", dateFilter);
      if (sortKey !== "DUE_ASC") params.set("sort", sortKey);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 300);
    return () => clearTimeout(handle);
  }, [search, statusFilter, dateFilter, sortKey, pathname, router]);

  /* Keyboard shortcut */
  const searchRef = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      const target = e.target;
      const typing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape" && typing) {
        target.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Counts */
  const counts = useMemo(() => {
    const pending = followUps.filter((item) => item.status === "PENDING");
    const due = (item) => new Date(item.dueAt);

    return {
      total: followUps.length,
      overdue: pending.filter((item) => due(item) < todayStart).length,
      dueToday: pending.filter(
        (item) => due(item) >= todayStart && due(item) <= todayEnd
      ).length,
      upcoming: pending.filter((item) => due(item) > todayEnd).length,
      completed: followUps.filter((item) => item.status === "COMPLETED").length,
    };
  }, [followUps, todayStart, todayEnd]);

  const tabCounts = {
    ALL: counts.total,
    OVERDUE: counts.overdue,
    TODAY: counts.dueToday,
    UPCOMING: counts.upcoming,
  };

  /* Filter + sort */
  const filteredFollowUps = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...followUps]
      .filter((item) => {
        const matchesSearch =
          !query ||
          item.title?.toLowerCase().includes(query) ||
          item.lead?.name?.toLowerCase().includes(query) ||
          item.lead?.phone?.toLowerCase().includes(query) ||
          item.agent?.name?.toLowerCase().includes(query);

        const matchesStatus =
          statusFilter === "ALL" || item.status === statusFilter;

        const due = new Date(item.dueAt);
        let matchesDate = true;
        if (dateFilter === "TODAY") {
          matchesDate = due >= todayStart && due <= todayEnd;
        } else if (dateFilter === "OVERDUE") {
          matchesDate = item.status === "PENDING" && due < todayStart;
        } else if (dateFilter === "UPCOMING") {
          matchesDate = item.status === "PENDING" && due > todayEnd;
        }

        return matchesSearch && matchesStatus && matchesDate;
      })
      .sort((a, b) => {
        const dueDiff =
          new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
        switch (sortKey) {
          case "DUE_ASC":
            return dueDiff;
          case "DUE_DESC":
            return -dueDiff;
          case "LEAD_ASC":
            return (a.lead?.name ?? "").localeCompare(b.lead?.name ?? "");
          case "STATUS_ASC":
            return a.status.localeCompare(b.status);
          default:
            return dueDiff;
        }
      });
  }, [
    followUps,
    search,
    statusFilter,
    dateFilter,
    sortKey,
    todayStart,
    todayEnd,
  ]);

  /* Grouping */
  const groups = useMemo(() => {
    const map = new Map();
    for (const item of filteredFollowUps) {
      const key = groupFor(item, todayStart, todayEnd);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    return groupOrder
      .filter((key) => (map.get(key)?.length ?? 0) > 0)
      .map((key) => ({ key, label: groupLabels[key], items: map.get(key) }));
  }, [filteredFollowUps, todayStart, todayEnd]);

  const hasActiveFilters =
    Boolean(search.trim()) || statusFilter !== "ALL" || dateFilter !== "ALL";

  function clearFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setDateFilter("ALL");
  }

  /* Optimistic status update with rollback */
  const updateStatus = useCallback(
    async (ids, status) => {
      if (ids.length === 0) return;

      const idSet = new Set(ids);
      const snapshot = followUps.filter((item) => idSet.has(item.id));

      setFollowUps((current) =>
        current.map((item) =>
          idSet.has(item.id) ? { ...item, status } : item
        )
      );
      setPendingIds((current) => new Set([...current, ...ids]));
      setError("");

      try {
        const results = await Promise.all(
          ids.map(async (id) => {
            const response = await fetch(`/api/follow-ups/${id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
              throw new Error(data.error || `Could not update ${id}.`);
            }
            return data;
          })
        );

        const byId = new Map(results.map((r) => [r.id, r]));

setFollowUps((current) =>
  current.map((item) =>
    byId.has(item.id)
      ? { ...item, ...byId.get(item.id) }
      : item
  )
);

        pushToast(
          ids.length === 1
            ? `Follow-up marked ${status.toLowerCase()}.`
            : `${ids.length} follow-ups marked ${status.toLowerCase()}.`
        );
        setSelected(new Set());
      } catch (err) {
        const byId = new Map(snapshot.map((item) => [item.id, item]));
        setFollowUps((current) =>
          current.map((item) => byId.get(item.id) ?? item)
        );
        const message =
          err instanceof Error ? err.message : "Something went wrong.";
        setError(message);
        pushToast(message, "error");
      } finally {
        setPendingIds((current) => {
          const next = new Set(current);
          for (const id of ids) next.delete(id);
          return next;
        });
        setBulkWorking(false);
      }
    },
    [followUps, pushToast]
  );

  /* Bulk actions */
  const selectedPending = useMemo(
    () =>
      followUps.filter(
        (item) => selected.has(item.id) && item.status === "PENDING"
      ),
    [followUps, selected]
  );

  async function runBulk(status) {
    if (selectedPending.length === 0) return;
    setBulkWorking(true);
    await updateStatus(
      selectedPending.map((item) => item.id),
      status
    );
  }

  function toggleSelect(id) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllPending() {
    const pendingIds = filteredFollowUps
      .filter((item) => item.status === "PENDING")
      .map((item) => item.id);
    setSelected((current) => {
      const allSelected =
        pendingIds.length > 0 && pendingIds.every((id) => current.has(id));
      return allSelected ? new Set() : new Set(pendingIds);
    });
  }

  const allPendingSelected = (() => {
    const pendingIds = filteredFollowUps
      .filter((item) => item.status === "PENDING")
      .map((item) => item.id);
    return pendingIds.length > 0 && pendingIds.every((id) => selected.has(id));
  })();

    async function openCreateModal() {
    setShowCreateModal(true);
    setOptionsLoading(true);

    try {
      const response = await fetch("/api/follow-ups/options");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load leads and agents.");
      }

      setFormOptions({
        leads: data.leads || [],
        agents: data.agents || [],
      });
    } catch (err) {
      pushToast(err.message || "Could not load form options.", "error");
    } finally {
      setOptionsLoading(false);
    }
  }

  async function handleCreateFollowUp(event) {
    event.preventDefault();

    if (createLoading) return;

    setCreateLoading(true);

    try {
      const activityTitle = createForm.title.trim()
        ? `${createForm.activityType} — ${createForm.title.trim()}`
        : createForm.activityType;

      const response = await fetch("/api/follow-ups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          leadId: createForm.leadId,
          agentId: createForm.agentId,
          title: activityTitle,
          dueAt: new Date(createForm.dueAt).toISOString(),
          notes: createForm.notes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create follow-up.");
      }

      setFollowUps((current) =>
        [...current, data].sort(
          (a, b) => new Date(a.dueAt) - new Date(b.dueAt)
        )
      );

      setShowCreateModal(false);

      setCreateForm({
        leadId: "",
        agentId: "",
        activityType: "Client Call",
        title: "",
        dueAt: getLocalDateTimeValue(),
        notes: "",
      });

      pushToast("Follow-up created successfully.");
    } catch (err) {
      pushToast(err.message || "Failed to create follow-up.", "error");
    } finally {
      setCreateLoading(false);
    }
  }

  /* Render */
  return (
    <main className="min-h-screen bg-slate-100/70">
      <header className="relative overflow-hidden bg-[#0F4C5C] px-4 pb-28 pt-28 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-black/10"
        />

        <div className="relative mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-sm text-teal-100/80">
            <CalendarCheck size={16} />
            <span>Lead relationship management</span>
          </div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Follow-ups
          </h1>
          <p className="mt-3 max-w-xl text-base text-teal-50/80">
            Keep every lead warm. See what is due, who owns it, and whether the
            WhatsApp reminder went out.
          </p>
          <button
  type="button"
  onClick={openCreateModal}
  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0F4C5C] shadow-lg transition hover:bg-teal-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
>
  <Plus size={18} />
  Create follow-up
</button>
        </div>
      </header>

      <div className="mx-auto -mt-16 max-w-6xl px-4 pb-24">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Overdue"
            value={counts.overdue}
            hint="Needs attention now"
            icon={AlertCircle}
            tone="bg-red-50 text-red-600"
            active={dateFilter === "OVERDUE"}
            onClick={() =>
              setDateFilter(dateFilter === "OVERDUE" ? "ALL" : "OVERDUE")
            }
          />
          <StatCard
            label="Due today"
            value={counts.dueToday}
            hint="Scheduled for today"
            icon={Clock3}
            tone="bg-amber-50 text-amber-600"
            active={dateFilter === "TODAY"}
            onClick={() =>
              setDateFilter(dateFilter === "TODAY" ? "ALL" : "TODAY")
            }
          />
          <StatCard
            label="Upcoming"
            value={counts.upcoming}
            hint="After today"
            icon={CalendarCheck}
            tone="bg-sky-50 text-sky-600"
            active={dateFilter === "UPCOMING"}
            onClick={() =>
              setDateFilter(dateFilter === "UPCOMING" ? "ALL" : "UPCOMING")
            }
          />
          <StatCard
            label="Completed"
            value={counts.completed}
            hint={`of ${counts.total} total`}
            icon={CheckCircle2}
            tone="bg-emerald-50 text-emerald-600"
            active={statusFilter === "COMPLETED"}
            onClick={() =>
              setStatusFilter(
                statusFilter === "COMPLETED" ? "ALL" : "COMPLETED"
              )
            }
          />
        </div>

        <section className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Follow-up schedule
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Search, filter, and update your team&apos;s follow-ups.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter by due date"
                className="inline-flex w-full overflow-x-auto rounded-xl bg-slate-100 p-1 lg:w-auto"
              >
                {dateTabs.map((tab) => {
                  const selectedTab = dateFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={selectedTab}
                      onClick={() => setDateFilter(tab.key)}
                      className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
                        selectedTab
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab.label}
                      <span
                        className={`rounded-full px-1.5 text-xs tabular-nums ${
                          selectedTab
                            ? tab.key === "OVERDUE" && tabCounts.OVERDUE > 0
                              ? "bg-red-100 text-red-700"
                              : "bg-slate-100 text-slate-600"
                            : "text-slate-500"
                        }`}
                      >
                        {tabCounts[tab.key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto_auto]">
              <div className="relative">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by lead, phone, agent, or title  (press /)"
                  aria-label="Search follow-ups"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0F4C5C] focus:bg-white focus:ring-4 focus:ring-teal-100"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by status"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#0F4C5C] focus:bg-white focus:ring-4 focus:ring-teal-100"
              >
                <option value="ALL">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              <select
                value={sortKey}
                onChange={(event) => setSortKey(event.target.value)}
                aria-label="Sort follow-ups"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#0F4C5C] focus:bg-white focus:ring-4 focus:ring-teal-100"
              >
                {sortOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  setSortKey((k) => (k === "DUE_ASC" ? "DUE_DESC" : "DUE_ASC"))
                }
                aria-label="Toggle sort direction"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C]"
              >
                <ArrowUpDown size={15} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <p>
                Showing{" "}
                <span className="font-medium text-slate-700">
                  {filteredFollowUps.length}
                </span>{" "}
                of {followUps.length} follow-ups
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-md font-medium text-[#0F4C5C] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C]"
                >
                  <X size={14} />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mx-5 mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="rounded p-0.5 opacity-70 transition hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {selectedPending.length > 0 && (
            <div className="mx-5 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#0F4C5C]/20 bg-teal-50 px-4 py-3 text-sm sm:mx-6">
              <span className="font-medium text-[#0F4C5C]">
                {selectedPending.length} selected
              </span>
              <div className="ml-auto flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={bulkWorking}
                  onClick={() => runBulk("COMPLETED")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F4C5C] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0b3844] disabled:opacity-60"
                >
                  {bulkWorking ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  Mark complete
                </button>
                <button
                  type="button"
                  disabled={bulkWorking}
                  onClick={() => runBulk("CANCELLED")}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                >
                  <XCircle size={14} />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="rounded-lg px-2 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {filteredFollowUps.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                <ClipboardList size={26} className="text-slate-400" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-800">
                {followUps.length === 0
                  ? "No follow-ups yet"
                  : "No follow-ups match these filters"}
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
                {followUps.length === 0
                  ? "Open a lead to schedule the first follow-up."
                  : "Clear the filters, or adjust your search to see more."}
              </p>
              {hasActiveFilters && followUps.length > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b3844] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-100/60 px-5 py-3 sm:px-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={allPendingSelected}
                    onChange={toggleSelectAllPending}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
                  />
                  Select all pending
                </label>
                <span className="text-xs text-slate-500">
                  Grouped by urgency
                </span>
              </div>

              <div className="space-y-6 border-t border-slate-100 bg-slate-100/60 p-4 sm:p-6">
                {groups.map((group) => (
                  <section key={group.key} aria-labelledby={`group-${group.key}`}>
                    <h3
                      id={`group-${group.key}`}
                      className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {group.label}
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                        {group.items.length}
                      </span>
                    </h3>

                    <ul className="space-y-5">
                      {group.items.map((item) => {
                        const isUpdating = pendingIds.has(item.id);
                        const isPending = item.status === "PENDING";
                        const overdue =
                          isPending && new Date(item.dueAt) < todayStart;
                        const dueDate = new Date(item.dueAt);
                        const railKey = overdue ? "OVERDUE" : item.status;
                        const muted = !isPending;

                        return (
                          <li
                            key={item.id}
                            className={`relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition hover:shadow-md motion-reduce:transition-none ${
                              overdue
                                ? "ring-red-200"
                                : "ring-slate-200 hover:ring-slate-300"
                            } ${muted ? "opacity-90" : ""}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`absolute inset-y-0 left-0 w-1.5 ${
                                railStyles[railKey] || railStyles.PENDING
                              }`}
                            />

                            <div
                              className={`flex flex-wrap items-start gap-4 border-b px-5 py-4 pl-7 sm:px-6 sm:pl-8 ${
                                overdue
                                  ? "border-red-100 bg-red-50/50"
                                  : "border-slate-100 bg-white"
                              }`}
                            >
                              {isPending && (
                                <input
                                  type="checkbox"
                                  checked={selected.has(item.id)}
                                  onChange={() => toggleSelect(item.id)}
                                  aria-label={`Select follow-up: ${item.title}`}
                                  className="mt-2 h-4 w-4 rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
                                />
                              )}

                              <div
                                className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ring-1 ring-inset ${
                                  overdue
                                    ? "bg-white text-red-700 ring-red-200"
                                    : "bg-slate-50 text-slate-700 ring-slate-200"
                                }`}
                              >
                                <span className="text-[11px] font-medium leading-none">
                                  {dueDate.toLocaleDateString(LOCALE, {
                                    month: "short",
                                  })}
                                </span>
                                <span className="mt-0.5 text-xl font-semibold leading-none tabular-nums">
                                  {dueDate.getDate()}
                                </span>
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4
                                    className={`text-base font-semibold ${
                                      item.status === "CANCELLED"
                                        ? "text-slate-500 line-through"
                                        : "text-slate-900"
                                    }`}
                                  >
                                    {item.title}
                                  </h4>
                                  <Badge
                                    className={
                                      statusStyles[item.status] ||
                                      "bg-slate-100 text-slate-600 ring-slate-200"
                                    }
                                  >
                                    {item.status}
                                  </Badge>
                                  {overdue && (
                                    <Badge className="bg-red-100 text-red-700 ring-red-200">
                                      <AlertCircle size={12} />
                                      Overdue
                                    </Badge>
                                  )}
                                </div>
                                {item.notes && (
                                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">
                                    {item.notes}
                                  </p>
                                )}
                              </div>

                              <div className="text-left sm:text-right">
                                <p className="text-sm font-semibold text-slate-800">
                                  {formatTime(item.dueAt)}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {formatFullDate(item.dueAt)}
                                </p>
                                {isPending && (
                                  <p
                                    className={`mt-0.5 text-xs font-medium ${
                                      overdue
                                        ? "text-red-600"
                                        : "text-[#0F4C5C]"
                                    }`}
                                  >
                                    {relativeDue(item.dueAt)}
                                  </p>
                                )}
                              </div>
                            </div>

                            <dl className="grid grid-cols-1 gap-3 px-5 py-4 pl-7 sm:px-6 sm:pl-8 md:grid-cols-3">
                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                  <UserRound size={13} />
                                  Lead
                                </dt>
                                <dd className="mt-3 flex items-center gap-3">
                                  <Avatar
                                    name={item.lead?.name}
                                    muted={muted}
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-900">
                                      {item.lead?.name || "Unknown lead"}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                      <Phone size={12} className="shrink-0" />
                                      {item.lead?.phone || "No phone number"}
                                    </p>
                                  </div>
                                </dd>
                              </div>

                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                  <UserRound size={13} />
                                  Assigned agent
                                </dt>
                                <dd className="mt-3 flex items-center gap-3">
                                  <Avatar name={item.agent?.name} muted />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-900">
                                      {item.agent?.name || "Unassigned"}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                      <Phone size={12} className="shrink-0" />
                                      {item.agent?.phone || "No agent phone"}
                                    </p>
                                  </div>
                                </dd>
                              </div>

                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                  <MessageCircle size={13} />
                                  WhatsApp reminder
                                </dt>
                                <dd className="mt-3">
                                  <Badge
                                    className={
                                      reminderStyles[item.reminderStatus] ||
                                      "bg-amber-50 text-amber-700 ring-amber-200"
                                    }
                                  >
                                    {item.reminderStatus || "PENDING"}
                                  </Badge>
                                  {item.reminderError &&
                                    item.reminderStatus === "FAILED" && (
                                      <p className="mt-2 text-xs leading-snug text-red-600">
                                        {item.reminderError}
                                      </p>
                                    )}
                                </dd>
                              </div>
                            </dl>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3 pl-7 sm:px-6 sm:pl-8">
                              <Link
                                href={`/admin/leads/${item.leadId}`}
                                className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-[#0F4C5C] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C]"
                              >
                                Open lead <ExternalLink size={14} />
                              </Link>

                              {isPending && (
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      updateStatus([item.id], "CANCELLED")
                                    }
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    <XCircle size={16} />
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      updateStatus([item.id], "COMPLETED")
                                    }
                                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0b3844] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {isUpdating ? (
                                      <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <CheckCircle2 size={16} />
                                    )}
                                    Complete
                                  </button>
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
            {showCreateModal && (
        <div
          className="fixed inset-0 z-50 top-17 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !createLoading) {
              setShowCreateModal(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-follow-up-title"
            className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2
                  id="create-follow-up-title"
                  className="text-xl font-semibold text-slate-900"
                >
                  Create follow-up
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Schedule an activity and assign it to an agent.
                </p>
              </div>

              <button
                type="button"
                disabled={createLoading}
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateFollowUp} className="space-y-5 p-6">
              <div>
                <label
                  htmlFor="followup-lead"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Select lead <span className="text-red-500">*</span>
                </label>

                <select
                  id="followup-lead"
                  required
                  value={createForm.leadId}
                  disabled={optionsLoading || createLoading}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      leadId: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-4 focus:ring-teal-100 disabled:bg-slate-50"
                >
                  <option value="">
                    {optionsLoading ? "Loading leads..." : "Choose a lead"}
                  </option>

                  {formOptions.leads.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.name} — {lead.phone || "No phone"}
                    </option>
                  ))}
                </select>

                {!optionsLoading && formOptions.leads.length === 0 && (
                  <p className="mt-2 text-xs text-red-600">
                    No leads available. Add a lead before scheduling a follow-up.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="followup-agent"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Assign agent
                  </label>

                  <select
                    id="followup-agent"
                    value={createForm.agentId}
                    disabled={optionsLoading || createLoading}
                    onChange={(event) =>
                      setCreateForm((current) => ({
                        ...current,
                        agentId: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-4 focus:ring-teal-100 disabled:bg-slate-50"
                  >
                    <option value="">Unassigned</option>
                    {formOptions.agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="followup-type"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Activity type
                  </label>

                  <select
                    id="followup-type"
                    value={createForm.activityType}
                    disabled={createLoading}
                    onChange={(event) =>
                      setCreateForm((current) => ({
                        ...current,
                        activityType: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-4 focus:ring-teal-100"
                  >
                    <option>Client Call</option>
                    <option>Property Visit</option>
                    <option>WhatsApp Follow-up</option>
                    <option>Price Negotiation</option>
                    <option>Document Collection</option>
                    <option>Client Meeting</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="followup-title"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Activity details
                </label>

                <input
                  id="followup-title"
                  type="text"
                  maxLength={120}
                  value={createForm.title}
                  disabled={createLoading}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="e.g. Discuss the villa's price"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-4 focus:ring-teal-100"
                />
              </div>

              <div>
                <label
                  htmlFor="followup-due"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Date and time <span className="text-red-500">*</span>
                </label>

                <input
                  id="followup-due"
                  type="datetime-local"
                  required
                  value={createForm.dueAt}
                  disabled={createLoading}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      dueAt: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-4 focus:ring-teal-100"
                />
              </div>

              <div>
                <label
                  htmlFor="followup-notes"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Notes
                </label>

                <textarea
                  id="followup-notes"
                  rows={3}
                  maxLength={2000}
                  value={createForm.notes}
                  disabled={createLoading}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  placeholder="Add relevant details for the assigned agent..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-4 focus:ring-teal-100"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={createLoading}
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    createLoading ||
                    optionsLoading ||
                    formOptions.leads.length === 0
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F4C5C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0b3844] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {createLoading && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  {createLoading ? "Creating..." : "Create follow-up"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </main>
  );
}