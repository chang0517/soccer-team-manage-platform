"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { confirmSheet } from "@/components/ui/ConfirmSheet";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { useSession } from "@/components/useSession";
import { POS_CATEGORY_LABELS, type AnnouncementRow } from "@/lib/types";

export default function NoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useSession();
  const [item, setItem] = useState<AnnouncementRow | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [feedbackDate, setFeedbackDate] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await fetch(`/api/announcements/${id}`);
    if (!res.ok) return;
    const data: AnnouncementRow = await res.json();
    setItem(data);
    setTitle(data.title);
    setBody(data.body);
    setFeedbackDate(data.feedbackDate ?? "");
  };

  useEffect(() => {
    load();
  }, [id]);

  if (!item) return <PageSkeleton />;

  const isAdmin = user?.role === "admin";
  const isCoachFeedback =
    item.category === "coach_feedback" || item.category === "position_feedback";
  const isPosition = item.category === "position_feedback";
  const isTraining = item.category === "training";
  const hasDate = isCoachFeedback || isTraining;
  const backHref = isCoachFeedback ? "/notice/coach" : isTraining ? "/notice/training" : "/notice";
  const backLabel = isCoachFeedback
    ? "← 피드백 목록"
    : isTraining
      ? "← 훈련 세션 목록"
      : "← 게시판";

  const save = async () => {
    setSaving(true);
    const res = await fetch(`/api/announcements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(hasDate ? { title, body, feedbackDate } : { title, body }),
    });
    setSaving(false);
    if (!res.ok) {
      toast.error("수정에 실패했어요");
      return;
    }
    setEditing(false);
    toast.success("수정했어요");
    load();
  };

  const remove = async () => {
    if (!(await confirmSheet({ title: "이 글을 삭제할까요?", destructive: true, confirmText: "삭제" }))) return;
    await fetch(`/api/announcements/${id}`, { method: "DELETE" });
    router.push(backHref);
  };

  const input = "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm";

  return (
    <div className="space-y-4">
      <Link href={backHref} className="text-sm text-blue-700">
        {backLabel}
      </Link>

      <div className="card p-4">
        {editing ? (
          <div className="space-y-3">
            {hasDate && (
              <label className="block text-xs font-semibold text-zinc-500">
                날짜
                <input
                  className={`${input} mt-1`}
                  type="date"
                  value={feedbackDate}
                  onChange={(e) => setFeedbackDate(e.target.value)}
                />
              </label>
            )}
            <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea
              className={`${input} resize-none ${isTraining ? "font-mono text-xs" : ""}`}
              rows={isTraining ? 16 : 8}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                onClick={save}
                disabled={saving}
                className="flex-1 rounded-xl bg-blue-700 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                저장
              </button>
              <button
                onClick={() => setEditing(false)}
                className="flex-1 rounded-2xl bg-zinc-100 py-2.5 text-sm font-semibold text-zinc-700"
              >
                취소
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between">
              <div>
                {isCoachFeedback && (
                  <span className="mb-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                    🗣️ {isPosition ? "포지션별 피드백" : "코치 피드백"}
                    {item.position ? ` · ${POS_CATEGORY_LABELS[item.position]}` : ""}
                  </span>
                )}
                {isTraining && (
                  <span className="mb-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                    🏋️ 훈련 세션
                  </span>
                )}
                <h1 className="text-[22px] font-extrabold tracking-tight">{item.title}</h1>
              </div>
              {isAdmin && (
                <div className="flex shrink-0 gap-2 text-xs">
                  <button
                    onClick={() => setEditing(true)}
                    className="text-blue-700 underline"
                  >
                    수정
                  </button>
                  <button onClick={remove} className="text-red-500 underline">
                    삭제
                  </button>
                </div>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {item.authorName} ·{" "}
              {hasDate && item.feedbackDate
                ? new Date(`${item.feedbackDate}T00:00:00`).toLocaleDateString("ko-KR")
                : new Date(item.createdAt).toLocaleString("ko-KR")}
            </p>
            {isCoachFeedback && item.summary && (
              <div className="mt-4 rounded-2xl bg-blue-50/70 p-3.5 ring-1 ring-blue-100">
                <p className="text-xs font-bold text-blue-700">✨ 핵심 요약</p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{item.summary}</p>
              </div>
            )}
            {isTraining ? (
              <iframe
                title={item.title}
                srcDoc={item.body}
                sandbox="allow-scripts allow-popups"
                className="mt-4 h-[75vh] w-full rounded-xl border border-zinc-200"
              />
            ) : (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
