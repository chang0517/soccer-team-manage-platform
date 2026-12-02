// 백엔드(lib/types.ts)의 타입 중 앱 화면에서 실제로 쓰는 것만 옮겨왔다.
// monorepo 패키지 공유까지는 이번 단계 범위 밖이라 일단 손으로 맞춰둔다 —
// 백엔드 타입이 바뀌면 여기도 같이 손봐야 한다.

export type UserRole = "admin" | "player";
export type UserStatus = "pending" | "approved" | "rejected";

export interface SessionUser {
  id: number;
  teamId: number;
  teamName: string;
  teamLogoUrl: string | null;
  username: string;
  displayName: string;
  role: UserRole;
  memberId: number | null;
}

export type PosGroup = "GK" | "CB" | "WB" | "DM" | "AM" | "WG" | "ST";

export type PosCategory = "ATT" | "MID" | "DEF";

export interface Member {
  id: number;
  name: string;
  backNo: number | null;
  pos1: PosGroup;
  pos2: PosGroup;
  isGuest: boolean;
  phone: string | null;
}

export type VoteStatus = "attend" | "maybe" | "absent";

export interface VoteRow {
  eventId: number;
  memberId: number;
  status: VoteStatus;
}

export interface SquadSlotAssign {
  slotId: string;
  memberId: number | null;
  memberId2?: number | null;
}

export interface QuarterSquad {
  starters: SquadSlotAssign[];
  bench: number[];
}

export interface SquadData {
  quarters: QuarterSquad[];
  generatedAt: string;
  confirmed?: boolean;
  approvedBy?: number[];
}

export interface QuarterGoalEntry {
  scorerId: number | null;
  assistId: number | null;
}

export interface QuarterRecordEntry {
  scored: number | null;
  conceded: number | null;
  goals: QuarterGoalEntry[];
}

export interface EventItem {
  id: number;
  title: string;
  type: "match" | "social";
  date: string;
  time: string;
  location: string;
  opponent: string;
  scored: number | null;
  conceded: number | null;
  notes: string;
  dutyOffense: string;
  dutyDefense: string;
  dutyBag3?: string;
  supplyBag?: string;
  vestBag?: string;
  waterDuty: string;
  iceboxDuty: string;
  recordLog: QuarterRecordEntry[] | null;
  squad: SquadData | null;
}

export interface RecordRow {
  eventId: number;
  memberId: number;
  played: number;
  goals: number;
  assists: number;
  position: PosGroup | "";
}

export interface MvpVoteRow {
  eventId: number;
  voterId: number;
  voteeId: number;
}

export interface CommentRow {
  id: number;
  eventId: number;
  memberId: number;
  body: string;
  createdAt: string;
}

export type AnnouncementCategory = "notice" | "coach_feedback" | "position_feedback" | "training";

export interface AnnouncementRow {
  id: number;
  title: string;
  body: string;
  authorName: string;
  category: AnnouncementCategory;
  feedbackDate: string | null;
  position?: PosCategory | null;
  summary?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Poll {
  id: number;
  title: string;
  createdBy: number;
  createdAt: string;
  closed: boolean;
  multiSelect: boolean;
}

export interface PollOption {
  id: number;
  pollId: number;
  label: string;
  order: number;
}

export interface PollDetail extends Poll {
  creatorName: string;
  options: PollOption[];
  voteCounts: Record<number, number>;
  optionVoters: Record<number, string[]>;
  voterCount: number;
  myOptionIds: number[];
}

export interface RankingRow {
  member: Member;
  played: number;
  goals: number;
  assists: number;
  cleanCount: number;
  cleanPts: number;
  mvpCount: number;
  total: number;
  streak: number;
  streakType: "goal" | "assist" | null;
}

export interface AppUser {
  id: number;
  teamId: number;
  username: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  memberId: number | null;
  createdAt: string;
  draftPos1: PosGroup | null;
  draftPos2: PosGroup | null;
  draftBackNo: number | null;
  draftPhone: string | null;
}

export interface HistoricalStats {
  memberId: number;
  games: number;
  goals: number;
  assists: number;
  cleanPts: number;
  bonusPts: number;
}

export interface HallOfFameRow {
  id: number;
  year: number;
  captainId: number | null;
  viceCaptainId: number | null;
  managerId: number | null;
  topScorerId: number | null;
  topAssistId: number | null;
  cleanSheetFirstId: number | null;
  overallFirstId: number | null;
}

export interface FineNotice {
  memberId: number;
  name: string;
  phone: string | null;
  missedEvents: { id: number; title: string; date: string }[];
  message: string;
}
