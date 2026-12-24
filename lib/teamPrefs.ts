import { getAppSetting, setAppSetting } from "./db";
import { DEFAULT_SEASON_START, parseSeasonStart } from "./season";

// 팀별 설정 중 teams 테이블 컬럼이 아니라 app_settings에 두는 것들.
const seasonStartKey = (teamId: number) => `season_start_${teamId}`;

export async function getSeasonStart(teamId: number): Promise<string> {
  const raw = await getAppSetting(seasonStartKey(teamId)).catch(() => null);
  return parseSeasonStart(raw) ?? DEFAULT_SEASON_START;
}

export async function setSeasonStart(teamId: number, start: string) {
  const v = parseSeasonStart(start);
  if (!v) throw new Error("시즌 시작일을 올바르게 입력해 주세요.");
  await setAppSetting(seasonStartKey(teamId), v);
}
