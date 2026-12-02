import { getSessionUser, requireAdmin } from "@/lib/auth";
import { deleteAnnouncement, getAnnouncement, updateAnnouncement } from "@/lib/db";
import { composePositionFeedback, trySummarizeFeedback } from "@/lib/llm";
import { POS_CATEGORY_LABELS, toPosCategory, type AnnouncementPatch } from "@/lib/types";

export const maxDuration = 60;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) return Response.json({ error: "로그인이 필요해요." }, { status: 401 });
  const { id } = await params;
  const announcement = await getAnnouncement(session.teamId, Number(id));
  if (!announcement) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(announcement);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ error: "운영진만 수정할 수 있어요." }, { status: 403 });
  }
  const { id } = await params;
  const body = await request.json();
  let title = String(body?.title ?? "").trim();
  let text = String(body?.body ?? "").trim();
  if (!title || !text) {
    return Response.json({ error: "제목과 내용을 입력해 주세요." }, { status: 400 });
  }
  let feedbackDate: string | null | undefined;
  if (body?.feedbackDate !== undefined) {
    feedbackDate = String(body.feedbackDate ?? "").trim() || null;
  }
  const existing = await getAnnouncement(admin.teamId, Number(id));
  if (!existing) return Response.json({ error: "not found" }, { status: 404 });
  let position = existing.position;
  let summary: string | null | undefined;
  if (existing.category === "position_feedback" && body?.position !== undefined) {
    const pos = toPosCategory(body.position);
    if (!pos) return Response.json({ error: "포지션을 선택해 주세요." }, { status: 400 });
    position = pos;
  }
  // 피드백 내용이 바뀌었으면 요약도 다시 뽑는다(실패하면 기존 요약 유지).
  const isFeedback =
    existing.category === "coach_feedback" || existing.category === "position_feedback";
  const changed = existing.title !== title || existing.body !== text;
  if (existing.category === "position_feedback" && (changed || position !== existing.position)) {
    // 포지션별 피드백은 수정해도 항상 LLM을 거쳐 다시 정리한다. 실패하면 수정하지 않는다.
    try {
      const composed = await composePositionFeedback(
        text,
        POS_CATEGORY_LABELS[position ?? "ATT"],
        title
      );
      title = composed.title;
      text = composed.body;
      summary = composed.summary;
    } catch (e) {
      return Response.json(
        { error: `AI가 피드백을 정리하지 못했어요. (${e instanceof Error ? e.message : "오류"})` },
        { status: 502 }
      );
    }
  } else if (isFeedback && changed) {
    const s = await trySummarizeFeedback(`${title}\n\n${text}`);
    if (s) summary = s;
  }
  const patch: AnnouncementPatch = { title, body: text };
  if (feedbackDate !== undefined) patch.feedbackDate = feedbackDate;
  if (existing.category === "position_feedback") patch.position = position;
  if (summary !== undefined) patch.summary = summary;
  await updateAnnouncement(admin.teamId, Number(id), patch);
  return Response.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ error: "운영진만 삭제할 수 있어요." }, { status: 403 });
  }
  const { id } = await params;
  await deleteAnnouncement(admin.teamId, Number(id));
  return Response.json({ ok: true });
}
