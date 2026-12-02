import { getSessionUser, requireAdmin } from "@/lib/auth";
import { deleteAnnouncement, getAnnouncement, updateAnnouncement } from "@/lib/db";
import { trySummarizeFeedback } from "@/lib/llm";
import { POS_GROUPS, type AnnouncementPatch } from "@/lib/types";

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
  const title = String(body?.title ?? "").trim();
  const text = String(body?.body ?? "").trim();
  if (!title || !text) {
    return Response.json({ error: "제목과 내용을 입력해 주세요." }, { status: 400 });
  }
  const patch: AnnouncementPatch = { title, body: text };
  if (body?.feedbackDate !== undefined) {
    patch.feedbackDate = String(body.feedbackDate ?? "").trim() || null;
  }
  const existing = await getAnnouncement(admin.teamId, Number(id));
  if (!existing) return Response.json({ error: "not found" }, { status: 404 });
  if (existing.category === "position_feedback" && body?.position !== undefined) {
    if (!POS_GROUPS.includes(body.position)) {
      return Response.json({ error: "포지션을 선택해 주세요." }, { status: 400 });
    }
    patch.position = body.position;
  }
  // 피드백 내용이 바뀌었으면 요약도 다시 뽑는다(실패하면 기존 요약 유지).
  const isFeedback =
    existing.category === "coach_feedback" || existing.category === "position_feedback";
  if (isFeedback && (existing.title !== title || existing.body !== text)) {
    const summary = await trySummarizeFeedback(`${title}\n\n${text}`);
    if (summary) patch.summary = summary;
  }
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
