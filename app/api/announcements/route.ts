import { getSessionUser } from "@/lib/auth";
import { createAnnouncement, listAnnouncements } from "@/lib/db";
import { trySummarizeFeedback } from "@/lib/llm";
import { POS_GROUPS, type PosGroup } from "@/lib/types";

// 로컬 LLM 요약을 기다리는 시간이 있어 기본 제한보다 넉넉히 잡는다.
export const maxDuration = 60;

export async function GET() {
  const session = await getSessionUser();
  if (!session) return Response.json({ error: "로그인이 필요해요." }, { status: 401 });
  return Response.json(await listAnnouncements(session.teamId));
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return Response.json({ error: "운영진만 작성할 수 있어요." }, { status: 403 });
  }
  const body = await request.json();
  const title = String(body?.title ?? "").trim();
  const text = String(body?.body ?? "").trim();
  const category =
    body?.category === "coach_feedback"
      ? "coach_feedback"
      : body?.category === "position_feedback"
        ? "position_feedback"
        : body?.category === "training"
          ? "training"
          : "notice";
  const isFeedback = category === "coach_feedback" || category === "position_feedback";
  const hasDate = isFeedback || category === "training";
  const feedbackDate = hasDate ? String(body?.feedbackDate ?? "").trim() || null : null;
  const position: PosGroup | null =
    category === "position_feedback" && POS_GROUPS.includes(body?.position)
      ? body.position
      : null;
  if (!title || !text) {
    return Response.json({ error: "제목과 내용을 입력해 주세요." }, { status: 400 });
  }
  if (hasDate && !feedbackDate) {
    return Response.json({ error: "날짜를 선택해 주세요." }, { status: 400 });
  }
  if (category === "position_feedback" && !position) {
    return Response.json({ error: "포지션을 선택해 주세요." }, { status: 400 });
  }
  // 피드백이면 로컬 LLM으로 핵심만 뽑아 함께 저장한다(실패하면 요약 없이 저장).
  const summary = isFeedback ? await trySummarizeFeedback(`${title}\n\n${text}`) : null;
  const announcement = await createAnnouncement(session.teamId, {
    title,
    body: text,
    authorName: session.displayName,
    category,
    feedbackDate,
    position,
    summary,
  });
  return Response.json(announcement, { status: 201 });
}
