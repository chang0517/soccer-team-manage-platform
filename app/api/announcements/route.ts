import { getSessionUser } from "@/lib/auth";
import { createAnnouncement, listAnnouncements } from "@/lib/db";
import { composePositionFeedback, trySummarizeFeedback } from "@/lib/llm";
import { POS_CATEGORY_LABELS, toPosCategory } from "@/lib/types";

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
  let title = String(body?.title ?? "").trim();
  let text = String(body?.body ?? "").trim();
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
  const position = category === "position_feedback" ? toPosCategory(body?.position) : null;
  // 포지션별 피드백은 제목을 비워 두면 LLM이 지어 준다.
  if ((category !== "position_feedback" && !title) || !text) {
    return Response.json({ error: "제목과 내용을 입력해 주세요." }, { status: 400 });
  }
  if (hasDate && !feedbackDate) {
    return Response.json({ error: "날짜를 선택해 주세요." }, { status: 400 });
  }
  if (category === "position_feedback" && !position) {
    return Response.json({ error: "포지션을 선택해 주세요." }, { status: 400 });
  }
  // 피드백이면 로컬 LLM으로 핵심만 뽑아 함께 저장한다(실패하면 요약 없이 저장).
  let summary: string | null = null;
  if (category === "position_feedback") {
    // 포지션별 피드백은 항상 LLM이 메모를 정리해서 쓴다. 실패하면 저장하지 않는다.
    try {
      const composed = await composePositionFeedback(
        text,
        POS_CATEGORY_LABELS[position!],
        title || undefined
      );
      title = composed.title;
      text = composed.body;
      summary = composed.summary;
    } catch (e) {
      return Response.json(
        {
          error: `AI가 피드백을 정리하지 못했어요. 잠시 후 다시 시도해 주세요. (${
            e instanceof Error ? e.message : "알 수 없는 오류"
          })`,
        },
        { status: 502 }
      );
    }
  } else if (isFeedback) {
    summary = await trySummarizeFeedback(`${title}\n\n${text}`);
  }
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
