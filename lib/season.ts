import { todayStr } from "./format";

/**
 * 시즌은 팀마다 정한 "시즌 시작일"(매년 월-일)에 시작해서 다음 해 같은 날 전날까지다.
 * 기본은 12월 15일 — 2026-12-15 ~ 2027-12-14 경기는 "2027 시즌"으로 묶인다.
 *
 * 시즌 이름(연도)은 그 시즌의 날수가 더 많이 걸친 해로 정한다. 시작일이 하반기(7월 초
 * 이후)이면 시작한 다음 해 이름, 상반기이면 시작한 해 이름이다(예: 3월 1일 시작이면
 * 2026-03-01 ~ 2027-02-28이 "2026 시즌", 1월 1일 시작이면 그 해 이름).
 */
export const DEFAULT_SEASON_START = "12-15";

/** "MM-DD" 형식이고 실제로 있는 날짜(2월 29일 제외)면 그대로, 아니면 null. */
export function parseSeasonStart(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const m = v.match(/^(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  const d = new Date(Date.UTC(2025, month - 1, day)); // 2025년은 평년
  if (d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function startParts(start: string): [number, number] {
  const [m, d] = (parseSeasonStart(start) ?? DEFAULT_SEASON_START).split("-").map(Number);
  return [m, d];
}

// 시작일이 한 해의 후반부(7월 3일 이후)면 시즌 대부분이 다음 해에 걸친다.
function startsInSecondHalf(sm: number, sd: number): boolean {
  const doy = (Date.UTC(2025, sm - 1, sd) - Date.UTC(2025, 0, 1)) / 86400000 + 1;
  return doy > 183;
}

export function seasonOf(dateStr: string, start: string = DEFAULT_SEASON_START): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [sm, sd] = startParts(start);
  const startYear = m > sm || (m === sm && d >= sd) ? y : y - 1;
  return startsInSecondHalf(sm, sd) ? startYear + 1 : startYear;
}

export function currentSeason(start: string = DEFAULT_SEASON_START): number {
  return seasonOf(todayStr(), start);
}

export function seasonLabel(season: number): string {
  return `${season} 시즌`;
}

/** 시즌 하나의 시작일·종료일(YYYY-MM-DD) — 설정 화면의 미리보기용. */
export function seasonRange(season: number, start: string = DEFAULT_SEASON_START) {
  const [sm, sd] = startParts(start);
  const startYear = startsInSecondHalf(sm, sd) ? season - 1 : season;
  const pad = (n: number) => String(n).padStart(2, "0");
  const next = new Date(Date.UTC(startYear + 1, sm - 1, sd) - 86400000);
  return {
    from: `${startYear}-${pad(sm)}-${pad(sd)}`,
    to: `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`,
  };
}
