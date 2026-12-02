import { GatewayNotConfiguredError, getGateway } from "./gateway";

export interface LlmParsedItem {
  name: string;
  goals: number;
  assists: number;
}

export interface LlmParseResult {
  scored: number | null;
  conceded: number | null;
  players: LlmParsedItem[];
}

const SYSTEM_PROMPT = `당신은 조기축구 경기 기록 메모를 정리하는 도우미입니다.
사용자가 붙여넣는 메모(쿼터별 득점/어시스트 기록, 최종 스코어 등)를 읽고
아래 형식의 JSON 객체 하나로만 답하세요. 설명, 코드블록, 다른 텍스트 없이
JSON만 출력하세요.

{
  "scored": 우리 팀 최종 득점(숫자) 또는 알 수 없으면 null,
  "conceded": 상대 팀 최종 실점(숫자) 또는 알 수 없으면 null,
  "players": [{"name":"메모에 적힌 이름 그대로","goals":숫자,"assists":숫자}]
}

규칙:
- players는 선수 이름별로 골 수와 어시스트 수를 합산하세요. 같은 선수가
  여러 번 나오면 하나로 합치세요. 골이나 어시스트가 없으면 0으로 두세요.
- scored/conceded는 메모에 "3:0", "3-0 승", "무실점", "클린시트",
  "실점 없음"처럼 최종 스코어나 클린시트 여부가 명시된 경우에만 채우고,
  추측하지 마세요. 클린시트/무실점이라는 표현만 있고 우리 팀 득점이
  명시 안 됐으면 conceded만 0으로 채우고 scored는 null로 두세요.
  메모에 스코어 정보가 전혀 없으면 둘 다 null로 두세요.`;

/** 마지막 항목 뒤에 쉼표를 남기고 바로 닫는 것처럼, 로컬 모델이 자주
 * 저지르는 흔한 JSON 문법 실수를 표준 JSON.parse가 받아들이기 전에
 * 고쳐본다. */
function repairJson(text: string): string {
  return text.replace(/,(\s*[}\]])/g, "$1"); // trailing comma
}

/** 로컬 모델이 같은 짧은 토큰(단어)을 수백 번 반복하며 폭주하는 경우를
 * 감지한다(예: "wall_wall_wall_..."). 이런 응답은 JSON 문법을 아무리
 * 손봐도 고칠 수 없는 근본적으로 망가진 생성이라 별도로 잡아낸다. */
export function looksDegenerate(text: string): boolean {
  return /(.{2,20}?)\1{9,}/.test(text);
}

export function extractJsonObject(text: string): Record<string, unknown> {
  const cleaned = text.trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("응답에서 JSON을 찾지 못했어요.");
  }
  const candidate = cleaned.slice(start, end + 1);
  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    try {
      parsed = JSON.parse(repairJson(candidate));
    } catch (e2) {
      throw new Error(
        `응답이 올바른 JSON이 아니에요: ${e2 instanceof Error ? e2.message : String(e2)}`
      );
    }
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("응답이 올바른 JSON 객체가 아니에요.");
  }
  return parsed as Record<string, unknown>;
}

function toNullableNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export interface GatewayMessage {
  role: "system" | "user";
  content: string;
}

/**
 * 서버(Vercel)에서 팀 맥미니의 Ollama 게이트웨이를 호출하고 응답 텍스트를
 * 반환한다. 게이트웨이는 Bearer 토큰으로 보호되어 있고, 내부적으로 로컬
 * Ollama의 OpenAI 호환 /v1/chat/completions로 요청을 그대로 전달한다.
 * 브라우저가 아니라 서버가 호출하므로 사용자는 어떤 기기에서든 쓸 수 있다.
 */
/** 게이트웨이가 호출할 모델명. 진행 상황 표시 등 다른 곳에서도 같은 값을
 * 쓸 수 있게 별도로 내보낸다. */
export function getConfiguredModel(): string {
  return process.env.OLLAMA_MODEL || "gemma4";
}

export async function callOllamaGateway(
  messages: GatewayMessage[],
  timeoutMs = 45000,
  // 로컬 모델이 같은 토큰을 반복하며 폭주할 때 응답 전체를 무한정 길게
  // 만들지 않도록 상한을 둔다 — 이 스키마들이 실제로 필요로 하는 양보다
  // 훨씬 넉넉하지만, 폭주 시 시간 예산을 통째로 잡아먹는 것은 막는다.
  maxTokens = 4000
): Promise<string> {
  const gateway = await getGateway();
  const model = getConfiguredModel();

  if (!gateway) throw new GatewayNotConfiguredError();
  const { url: gatewayUrl, secret } = gateway;

  const res = await fetch(gatewayUrl, {
    method: "POST",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
    // JSON 모드를 강제해서 앞뒤에 설명이나 코드블록을 덧붙이는 것 같은
    // 형식 이탈을 최대한 줄인다(스키마 자체를 보장하진 않지만, 최소한
    // 파싱 가능한 JSON 객체 하나만 나오게는 해준다).
    //
    // reasoning_effort: "none" — Gemma 4 / GLM-4.7처럼 "생각하는" 모델이
    // 답을 내기 전에 reasoning 토큰을 길게 쓰다가 max_tokens에 걸려 정작
    // 답을 못 내거나(빈 content), 그 과정에서 스키마와 무관한 이상한 내용을
    // 만드는 걸 봐서 아예 꺼둔다. boolean(false)이 아니라 문자열이어야
    // 한다 — boolean을 주면 Ollama가 타입 에러를 낸다. non-reasoning
    // 모델에는 무시되는 필드라 안전하다.
    body: JSON.stringify({
      model,
      stream: false,
      messages,
      response_format: { type: "json_object" },
      max_tokens: maxTokens,
      reasoning_effort: "none",
    }),
  });
  if (!res.ok) {
    throw new Error(`게이트웨이 응답 오류 (HTTP ${res.status})`);
  }
  const data = await res.json();
  const message = data?.choices?.[0]?.message;
  const content: string | undefined = message?.content;
  if (!content) {
    // "생각하는" 모델은 답을 내기 전에 reasoning 토큰을 먼저 쓰는데,
    // max_tokens에 걸려 실제 답변을 못 내는 경우가 있다. 원인을 바로
    // 알 수 있게 finish_reason과 reasoning 미리보기를 에러에 남긴다.
    const finishReason = data?.choices?.[0]?.finish_reason;
    const reasoning = message?.reasoning_content ?? message?.reasoning;
    throw new Error(
      `응답에서 내용을 찾지 못했어요. finish_reason=${finishReason ?? "?"} reasoning=${
        typeof reasoning === "string" ? reasoning.slice(0, 300) : "(없음)"
      }`
    );
  }
  return content;
}

/**
 * 경기 기록 메모를 팀 맥미니의 Ollama 게이트웨이로 파싱한다.
 */
export async function parseMatchNotesViaGateway(
  notes: string
): Promise<LlmParseResult> {
  const content = await callOllamaGateway([
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: notes },
  ]);
  const obj = extractJsonObject(content);
  const rawPlayers = Array.isArray(obj.players) ? obj.players : [];
  const players: LlmParsedItem[] = rawPlayers
    .filter(
      (it): it is { name: string; goals?: number; assists?: number } =>
        !!it && typeof (it as { name?: unknown }).name === "string"
    )
    .map((it) => ({
      name: it.name,
      goals: Number(it.goals) || 0,
      assists: Number(it.assists) || 0,
    }));
  return {
    scored: toNullableNumber(obj.scored),
    conceded: toNullableNumber(obj.conceded),
    players,
  };
}

const FEEDBACK_SUMMARY_PROMPT = `당신은 조기축구 팀의 코치 피드백 글을 정리하는 도우미입니다.
사용자가 붙여넣는 피드백 글을 읽고, 선수들이 빠르게 훑어볼 수 있도록
가장 중요한 내용만 뽑아 아래 형식의 JSON 객체 하나로만 답하세요.
설명, 코드블록, 다른 텍스트 없이 JSON만 출력하세요.

{"points": ["핵심 내용 1", "핵심 내용 2", "핵심 내용 3"]}

규칙:
- points는 한국어 한 문장씩, 최대 5개. 각 항목은 60자 이내로 짧게 쓰세요.
- 글에 실제로 적힌 내용만 쓰고, 없는 내용을 지어내거나 추측하지 마세요.
- 잘한 점, 개선할 점, 다음에 할 일(과제)처럼 행동으로 이어지는 내용을 우선하세요.
- 인사말·잡담·중복되는 내용은 빼세요.`;

/**
 * 피드백 본문에서 핵심 내용을 뽑아 줄바꿈으로 구분된 "• ..." 목록 문자열로
 * 돌려준다. 맥미니 게이트웨이가 꺼져 있거나 모델이 엉뚱한 응답을 하면 던지니
 * 호출하는 쪽에서 잡아서 요약 없이 저장하도록 처리한다.
 */
export async function summarizeFeedbackViaGateway(text: string): Promise<string> {
  const content = await callOllamaGateway(
    [
      { role: "system", content: FEEDBACK_SUMMARY_PROMPT },
      { role: "user", content: text },
    ],
    30000,
    800
  );
  if (looksDegenerate(content)) throw new Error("요약 응답이 올바르지 않아요.");
  const obj = extractJsonObject(content);
  const points = (Array.isArray(obj.points) ? obj.points : [])
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .map((p) => p.trim().replace(/^[•\-*]\s*/, ""))
    .slice(0, 5);
  if (points.length === 0) throw new Error("요약할 내용을 찾지 못했어요.");
  return points.map((p) => `• ${p}`).join("\n");
}

/** 실패해도 글 저장은 막지 않도록 에러를 삼키고 null을 돌려준다. */
export async function trySummarizeFeedback(text: string): Promise<string | null> {
  try {
    return await summarizeFeedbackViaGateway(text);
  } catch {
    return null;
  }
}

const POSITION_FEEDBACK_PROMPT = `당신은 조기축구 팀의 포지션별 피드백 글을 대신 써 주는 도우미입니다.
사용자가 적은 거친 메모(코치가 한 말, 관찰한 내용 등)를 읽고, 해당 포지션 선수들이
읽기 좋은 피드백 글로 정리해 아래 형식의 JSON 객체 하나로만 답하세요.
설명, 코드블록, 다른 텍스트 없이 JSON만 출력하세요.

{
  "title": "20자 이내의 짧은 제목",
  "body": "정리된 피드백 본문",
  "points": ["핵심 내용 1", "핵심 내용 2", "핵심 내용 3"]
}

규칙:
- 한국어로, 선수들에게 전하는 담백한 말투로 쓰세요.
- body는 잘한 점 / 개선할 점 / 다음에 할 일처럼 메모에 실제로 있는 내용만
  문단이나 줄바꿈으로 구분해 정리하세요. 메모에 없는 내용을 지어내지 마세요.
- points는 가장 중요한 내용만 최대 5개, 각 60자 이내의 한 문장으로 쓰세요.
- 사용자가 제목을 이미 정해 줬다면 title은 그 제목을 그대로 쓰세요.`;

export interface ComposedFeedback {
  title: string;
  body: string;
  summary: string;
}

/**
 * 포지션별 피드백은 운영진이 적은 메모를 로컬 LLM이 제목·본문·요약으로
 * 정리해서 올린다. 게이트웨이가 꺼져 있거나 응답이 이상하면 던지고,
 * 호출하는 쪽은 이 경우 글을 저장하지 않는다(LLM을 거치지 않은 글은 올리지 않음).
 */
export async function composePositionFeedback(
  notes: string,
  positionLabel: string,
  titleHint?: string
): Promise<ComposedFeedback> {
  const content = await callOllamaGateway(
    [
      { role: "system", content: POSITION_FEEDBACK_PROMPT },
      {
        role: "user",
        content: `포지션: ${positionLabel}\n${titleHint ? `제목: ${titleHint}\n` : ""}메모:\n${notes}`,
      },
    ],
    45000,
    1500
  );
  if (looksDegenerate(content)) throw new Error("AI 응답이 올바르지 않아요.");
  const obj = extractJsonObject(content);
  const title = typeof obj.title === "string" ? obj.title.trim() : "";
  const body = typeof obj.body === "string" ? obj.body.trim() : "";
  const points = (Array.isArray(obj.points) ? obj.points : [])
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .map((p) => p.trim().replace(/^[•\-*]\s*/, ""))
    .slice(0, 5);
  if (!body || points.length === 0) throw new Error("AI가 피드백을 정리하지 못했어요.");
  return {
    title: (titleHint || title || "포지션별 피드백").slice(0, 60),
    body,
    summary: points.map((p) => `• ${p}`).join("\n"),
  };
}
