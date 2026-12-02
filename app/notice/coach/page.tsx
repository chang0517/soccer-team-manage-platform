"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useSession } from "@/components/useSession";
import { POS_CATEGORY_LABELS, type AnnouncementRow, type PosCategory } from "@/lib/types";

const POS_CATEGORIES: PosCategory[] = ["ATT", "MID", "DEF"];

type Tab = "coach" | "position";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDateHeader(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

export default function FeedbackPage() {
  const { user } = useSession();
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>("coach");
  const [posFilter, setPosFilter] = useState<PosCategory | "ALL">("ALL");
  const [formPos, setFormPos] = useState<PosCategory>("ATT");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [feedbackDate, setFeedbackDate] = useState(todayStr());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () =>
    fetch("/api/announcements")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: AnnouncementRow[]) => {
        setItems(rows);
        setLoaded(true);
      });

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    // 포지션별 피드백은 제목을 비워 두면 AI가 지어 준다.
    if ((tab === "coach" && !title.trim()) || !body.trim() || !feedbackDate || saving) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        tab === "coach"
          ? { title, body, category: "coach_feedback", feedbackDate }
          : { title, body, category: "position_feedback", feedbackDate, position: formPos }
      ),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "작성에 실패했어요.");
      return;
    }
    setTitle("");
    setBody("");
    setFeedbackDate(todayStr());
    setShowForm(false);
    toast.success(
      data.summary ? "피드백을 올리고 핵심을 정리했어요" : "피드백을 올렸어요 (요약은 만들지 못했어요)"
    );
    load();
  };

  const input = "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm";

  const category = tab === "coach" ? "coach_feedback" : "position_feedback";
  const feedback = items.filter(
    (a) =>
      a.category === category &&
      (tab === "coach" || posFilter === "ALL" || a.position === posFilter)
  );
  const groups = new Map<string, AnnouncementRow[]>();
  for (const a of feedback) {
    const key = a.feedbackDate ?? a.createdAt.slice(0, 10);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  const sortedDates = [...groups.keys()].sort((a, b) => (a < b ? 1 : -1));

  return (
    <div className="space-y-4">
      <Link href="/notice" className="text-sm font-semibold text-blue-700">
        ← 게시판
      </Link>
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-extrabold tracking-tight">🗣️ 피드백</h1>
        {user?.role === "admin" && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-full bg-blue-700 px-4 py-2 text-sm font-bold text-white shadow-md shadow-blue-700/20"
          >
            {showForm ? "닫기" : "+ 피드백 기록"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-100 p-1">
        {(
          [
            ["coach", "코치 피드백"],
            ["position", "포지션별 피드백"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-xl py-2 text-sm font-bold transition-colors ${
              tab === key ? "bg-white text-blue-700 shadow-sm" : "text-zinc-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "position" && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(["ALL", ...POS_CATEGORIES] as (PosCategory | "ALL")[]).map((p) => (
            <button
              key={p}
              onClick={() => setPosFilter(p)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                posFilter === p ? "bg-blue-700 text-white" : "bg-zinc-100 text-zinc-600"
              }`}
            >
              {p === "ALL" ? "전체" : POS_CATEGORY_LABELS[p]}
            </button>
          ))}
        </div>
      )}

      {showForm && (
        <div className="space-y-3 rounded-3xl bg-blue-50/70 ring-1 ring-blue-100 p-4">
          {tab === "position" && (
            <label className="block text-xs font-semibold text-zinc-500">
              포지션
              <select
                className={`${input} mt-1`}
                value={formPos}
                onChange={(e) => setFormPos(e.target.value as PosCategory)}
              >
                {POS_CATEGORIES.map((p) => (
                  <option key={p} value={p}>
                    {POS_CATEGORY_LABELS[p]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-xs font-semibold text-zinc-500">
            날짜
            <input
              className={`${input} mt-1`}
              type="date"
              value={feedbackDate}
              onChange={(e) => setFeedbackDate(e.target.value)}
            />
          </label>
          <input
            className={input}
            placeholder={tab === "position" ? "제목 (비워 두면 AI가 지어요)" : "제목"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className={`${input} resize-none`}
            rows={5}
            placeholder={
              tab === "position"
                ? "메모를 편하게 적어 주세요. AI가 포지션 피드백으로 정리해서 올려요."
                : "내용"
            }
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            onClick={submit}
            disabled={
              saving || (tab === "coach" && !title.trim()) || !body.trim() || !feedbackDate
            }
            className="w-full rounded-2xl bg-blue-700 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/20 disabled:opacity-40"
          >
            {saving
              ? "AI가 정리하는 중…"
              : tab === "position"
                ? "AI로 정리해서 올리기"
                : "기록하기"}
          </button>
        </div>
      )}

      {!loaded && <ListSkeleton rows={3} />}

      {loaded && feedback.length === 0 && (
        <p className="card p-8 text-center text-sm text-zinc-400">
          {tab === "coach" ? "아직 기록된 코치 피드백이 없어요." : "아직 기록된 포지션별 피드백이 없어요."}
        </p>
      )}

      <div className="stagger space-y-5">
        {sortedDates.map((date) => (
          <div key={date}>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-zinc-400">
              {formatDateHeader(date)}
            </p>
            <div className="space-y-2">
              {groups.get(date)!.map((a) => (
                <Link
                  key={a.id}
                  href={`/notice/${a.id}`}
                  className="block card p-4 transition-colors hover:bg-zinc-50"
                >
                  {a.position && (
                    <span className="mb-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                      {POS_CATEGORY_LABELS[a.position]}
                    </span>
                  )}
                  <p className="font-semibold">{a.title}</p>
                  {a.summary && (
                    <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-zinc-600">
                      {a.summary}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-zinc-400">{a.authorName}</p>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
