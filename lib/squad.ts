import type { Member, PosGroup, QuarterSquad, SquadData, SquadSlotAssign } from "./types";
import { POS_SHORT } from "./types";

export const QUARTER_COUNT = 4;

// 깃헙 PR 승인처럼, 운영진이 이 인원수 이상 승인해야 스쿼드가 확정(잠금)된다.
export const SQUAD_APPROVAL_THRESHOLD = 3;

// 스쿼드가 확정(잠금) 상태인지 판단한다. 예전 방식(confirmed 플래그를 운영진
// 1명이 직접 켬)으로 이미 확정된 과거 데이터는 그대로 확정 상태로 인정하고,
// 그 외에는 approvedBy에 쌓인 운영진 승인 수로 판단한다.
export function isSquadConfirmed(squad: SquadData | null | undefined): boolean {
  if (!squad) return false;
  if (squad.confirmed) return true;
  return (squad.approvedBy?.length ?? 0) >= SQUAD_APPROVAL_THRESHOLD;
}

export type SlotCategory = "GK" | "DF" | "MF" | "FW";

/** 자리(슬롯)의 성격. 어느 포메이션에서든 같은 id는 같은 성격이다. */
export interface SlotInfo {
  id: string;
  accepts: PosGroup[];
  label: string;
  category: SlotCategory;
  /** 클린시트 판정용 확정 포지션 — 오직 그 자리 자체가 GK·CB·WB·DM일 때만 있다. */
  finalPos: PosGroup | "";
}

export interface SlotDef extends SlotInfo {
  x: number;
  y: number;
}

// 화면·기록에서 자리를 늘어놓는 순서(뒤→앞, 왼쪽→오른쪽)도 이 목록의 순서를 따른다.
export const SLOT_CATALOG: SlotInfo[] = [
  { id: "GK", accepts: ["GK"], label: "GK", category: "GK", finalPos: "GK" },
  { id: "LB", accepts: ["WB"], label: "LB", category: "DF", finalPos: "WB" },
  { id: "LWB", accepts: ["WB"], label: "LWB", category: "DF", finalPos: "WB" },
  { id: "LCB", accepts: ["CB"], label: "CB", category: "DF", finalPos: "CB" },
  { id: "CB", accepts: ["CB"], label: "CB", category: "DF", finalPos: "CB" },
  { id: "RCB", accepts: ["CB"], label: "CB", category: "DF", finalPos: "CB" },
  { id: "RB", accepts: ["WB"], label: "RB", category: "DF", finalPos: "WB" },
  { id: "RWB", accepts: ["WB"], label: "RWB", category: "DF", finalPos: "WB" },
  { id: "DM", accepts: ["DM"], label: "DM", category: "MF", finalPos: "DM" },
  { id: "LDM", accepts: ["DM"], label: "DM", category: "MF", finalPos: "DM" },
  { id: "RDM", accepts: ["DM"], label: "DM", category: "MF", finalPos: "DM" },
  { id: "LM", accepts: ["WG", "AM"], label: "LM", category: "MF", finalPos: "" },
  { id: "LCM", accepts: ["DM", "AM"], label: "CM", category: "MF", finalPos: "" },
  { id: "AM", accepts: ["AM", "WG"], label: "AM", category: "MF", finalPos: "" },
  { id: "RCM", accepts: ["DM", "AM"], label: "CM", category: "MF", finalPos: "" },
  { id: "RM", accepts: ["WG", "AM"], label: "RM", category: "MF", finalPos: "" },
  { id: "LW", accepts: ["WG", "AM"], label: "LW", category: "FW", finalPos: "" },
  { id: "LS", accepts: ["ST"], label: "ST", category: "FW", finalPos: "" },
  { id: "ST", accepts: ["ST"], label: "ST", category: "FW", finalPos: "" },
  { id: "RS", accepts: ["ST"], label: "ST", category: "FW", finalPos: "" },
  { id: "RW", accepts: ["WG", "AM"], label: "RW", category: "FW", finalPos: "" },
];

const SLOT_BY_ID = new Map(SLOT_CATALOG.map((s, i) => [s.id, { info: s, order: i }]));

export function slotInfo(slotId: string): SlotInfo | undefined {
  return SLOT_BY_ID.get(slotId)?.info;
}

/** 자리를 보여줄 때의 정렬 순서(카탈로그 순서). 모르는 자리는 맨 뒤. */
export function slotOrder(slotId: string): number {
  return SLOT_BY_ID.get(slotId)?.order ?? 999;
}

export interface Formation {
  id: string;
  /** 한 줄 설명 */
  note: string;
  slots: { id: string; x: number; y: number }[];
}

export const DEFAULT_FORMATION = "4-1-2-2-1";

// 좌표는 필드 위에서의 위치(%): x는 왼→오, y는 위(상대 골대)→아래(우리 골대).
export const FORMATIONS: Formation[] = [
  {
    // 수미 한 명이 뒤에서 지키고 그 앞 두 명의 CM이 박스투박스, 좌우 두 명은 공미·윙어
    // 겸업으로 폭과 침투를 담당, 최전방엔 스트라이커 한 명만 둔다.
    id: "4-1-2-2-1",
    note: "수미 1 · CM 2 · 윙 2 · 원톱",
    slots: [
      { id: "GK", x: 50, y: 91 },
      { id: "LB", x: 13, y: 72 },
      { id: "LCB", x: 37, y: 77 },
      { id: "RCB", x: 63, y: 77 },
      { id: "RB", x: 87, y: 72 },
      { id: "DM", x: 50, y: 60 },
      { id: "LCM", x: 30, y: 46 },
      { id: "RCM", x: 70, y: 46 },
      { id: "LW", x: 16, y: 26 },
      { id: "RW", x: 84, y: 26 },
      { id: "ST", x: 50, y: 13 },
    ],
  },
  {
    id: "4-4-2",
    note: "미드필더 4 · 투톱",
    slots: [
      { id: "GK", x: 50, y: 91 },
      { id: "LB", x: 13, y: 72 },
      { id: "LCB", x: 37, y: 77 },
      { id: "RCB", x: 63, y: 77 },
      { id: "RB", x: 87, y: 72 },
      { id: "LM", x: 13, y: 46 },
      { id: "LCM", x: 37, y: 50 },
      { id: "RCM", x: 63, y: 50 },
      { id: "RM", x: 87, y: 46 },
      { id: "LS", x: 36, y: 17 },
      { id: "RS", x: 64, y: 17 },
    ],
  },
  {
    id: "4-3-3",
    note: "수미 1 · CM 2 · 스리톱",
    slots: [
      { id: "GK", x: 50, y: 91 },
      { id: "LB", x: 13, y: 72 },
      { id: "LCB", x: 37, y: 77 },
      { id: "RCB", x: 63, y: 77 },
      { id: "RB", x: 87, y: 72 },
      { id: "DM", x: 50, y: 60 },
      { id: "LCM", x: 30, y: 46 },
      { id: "RCM", x: 70, y: 46 },
      { id: "LW", x: 16, y: 20 },
      { id: "ST", x: 50, y: 13 },
      { id: "RW", x: 84, y: 20 },
    ],
  },
  {
    id: "4-2-3-1",
    note: "더블 수미 · 공미 라인 3 · 원톱",
    slots: [
      { id: "GK", x: 50, y: 91 },
      { id: "LB", x: 13, y: 72 },
      { id: "LCB", x: 37, y: 77 },
      { id: "RCB", x: 63, y: 77 },
      { id: "RB", x: 87, y: 72 },
      { id: "LDM", x: 36, y: 58 },
      { id: "RDM", x: 64, y: 58 },
      { id: "LW", x: 16, y: 36 },
      { id: "AM", x: 50, y: 33 },
      { id: "RW", x: 84, y: 36 },
      { id: "ST", x: 50, y: 13 },
    ],
  },
  {
    id: "3-5-2",
    note: "스리백 · 윙백 2 · 미드 3 · 투톱",
    slots: [
      { id: "GK", x: 50, y: 91 },
      { id: "LCB", x: 26, y: 72 },
      { id: "CB", x: 50, y: 72 },
      { id: "RCB", x: 74, y: 72 },
      { id: "LWB", x: 10, y: 54 },
      { id: "RWB", x: 90, y: 54 },
      { id: "DM", x: 50, y: 58 },
      { id: "LCM", x: 32, y: 42 },
      { id: "RCM", x: 68, y: 42 },
      { id: "LS", x: 36, y: 17 },
      { id: "RS", x: 64, y: 17 },
    ],
  },
  {
    id: "3-4-3",
    note: "스리백 · 윙백 2 · CM 2 · 스리톱",
    slots: [
      { id: "GK", x: 50, y: 91 },
      { id: "LCB", x: 26, y: 72 },
      { id: "CB", x: 50, y: 72 },
      { id: "RCB", x: 74, y: 72 },
      { id: "LWB", x: 10, y: 54 },
      { id: "LCM", x: 38, y: 52 },
      { id: "RCM", x: 62, y: 52 },
      { id: "RWB", x: 90, y: 54 },
      { id: "LW", x: 18, y: 24 },
      { id: "ST", x: 50, y: 14 },
      { id: "RW", x: 82, y: 24 },
    ],
  },
  {
    id: "5-3-2",
    note: "파이브백 · 미드 3 · 투톱",
    slots: [
      { id: "GK", x: 50, y: 91 },
      { id: "LWB", x: 9, y: 60 },
      { id: "LCB", x: 26, y: 72 },
      { id: "CB", x: 50, y: 72 },
      { id: "RCB", x: 74, y: 72 },
      { id: "RWB", x: 91, y: 60 },
      { id: "DM", x: 50, y: 56 },
      { id: "LCM", x: 32, y: 42 },
      { id: "RCM", x: 68, y: 42 },
      { id: "LS", x: 36, y: 17 },
      { id: "RS", x: 64, y: 17 },
    ],
  },
];

const FORMATION_BY_ID = new Map(FORMATIONS.map((f) => [f.id, f]));

export function getFormation(id?: string | null): Formation {
  return FORMATION_BY_ID.get(id ?? "") ?? FORMATION_BY_ID.get(DEFAULT_FORMATION)!;
}

export function isFormationId(id: unknown): id is string {
  return typeof id === "string" && FORMATION_BY_ID.has(id);
}

/** 포메이션의 자리 목록(성격 + 필드 위 좌표). */
export function formationSlots(id?: string | null): SlotDef[] {
  return getFormation(id).slots.map((s) => ({ ...SLOT_BY_ID.get(s.id)!.info, x: s.x, y: s.y }));
}

// 예전 코드가 쓰던 기본 포메이션(4-1-2-2-1)의 자리 목록.
export const FORMATION_SLOTS: SlotDef[] = formationSlots(DEFAULT_FORMATION);

/** 스쿼드가 쓰는 포메이션 id(없으면 기본). */
export function squadFormation(squad: { formation?: string } | null | undefined): string {
  return getFormation(squad?.formation).id;
}

/** 모든 쿼터의 자리 구성이 그 스쿼드의 포메이션과 맞는지. */
export function isSquadShapeValid(squad: SquadData): boolean {
  const ids = new Set(getFormation(squad.formation).slots.map((s) => s.id));
  return squad.quarters.every(
    (q) => Array.isArray(q.starters) && q.starters.every((s) => ids.has(s.slotId))
  );
}

export const SLOT_CATEGORY_COLORS: Record<
  SlotCategory,
  { bg: string; text: string }
> = {
  GK: { bg: "bg-amber-400", text: "text-amber-950" },
  DF: { bg: "bg-sky-400", text: "text-sky-950" },
  MF: { bg: "bg-violet-300", text: "text-violet-950" },
  FW: { bg: "bg-rose-400", text: "text-rose-950" },
};

export function slotAccepts(slotId: string): PosGroup[] {
  return slotInfo(slotId)?.accepts ?? [];
}

/**
 * 슬롯 표시용 라벨. 받는 포지션이 하나뿐이고 그게 슬롯 라벨과 같으면
 * ("GK · GK", "CB · CB" 같은 중복) 라벨 하나만 보여준다.
 */
export function slotDisplayLabel(slot: SlotDef): string {
  if (slot.accepts.length === 1 && POS_SHORT[slot.accepts[0]] === slot.label) {
    return slot.label;
  }
  return `${slot.label} · ${slot.accepts.map((g) => POS_SHORT[g]).join("/")}`;
}

/**
 * 슬롯에 배정된 선수의 실제 선호 포지션을 반환한다 (1순위가 슬롯과 맞으면 1순위,
 * 아니면 2순위, 그것도 아니면 슬롯이 받는 포지션 중 첫 번째).
 */
export function slotPositionFor(slotId: string, member: Member): PosGroup | "" {
  const accepts = slotAccepts(slotId);
  if (accepts.includes(member.pos1)) return member.pos1;
  if (accepts.includes(member.pos2)) return member.pos2;
  return accepts[0] ?? "";
}

/**
 * 클린시트 판정용 "최종 확정 포지션". 선수의 선호 포지션과 무관하게, 그 쿼터에
 * 실제로 배정된 슬롯 자체가 무엇인지로만 판단한다 — LCM·RCM은 DM·AM을 겸업으로
 * 받는 슬롯이라 선수의 1순위가 DM(수미)이어도, 그 쿼터의 확정 포지션은 항상
 * CM이라 클린시트 대상(GK·CB·WB·DM)에 들지 않는다. 오직 슬롯 id가 "DM"인
 * 경우에만 수미로 인정한다.
 */
export function slotFinalPosition(slotId: string): PosGroup | "" {
  return slotInfo(slotId)?.finalPos ?? "";
}

function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 포지션(PosGroup)이 속한 슬롯 카테고리(수비/미드필더/공격/GK). */
export function categoryOf(pos: PosGroup): SlotCategory {
  if (pos === "GK") return "GK";
  if (pos === "CB" || pos === "WB") return "DF";
  if (pos === "DM" || pos === "AM") return "MF";
  return "FW"; // WG, ST
}

// 자동 배치에서 한 사람이 뛰는 최대 쿼터 수. 인원이 모자라도 이 이상은
// 넣지 않고, 남는 자리는 빈칸으로 둔다(운영진이 직접 채우거나 "빈 자리
// 자동 채우기"로 2순위 포지션 선수를 넣는다).
export const MAX_AUTO_QUARTERS = 3;

const LINES: SlotCategory[] = ["GK", "DF", "MF", "FW"];

function subsets(k: number): number[][] {
  const out: number[][] = [];
  const walk = (from: number, cur: number[]) => {
    if (cur.length === k) {
      out.push(cur);
      return;
    }
    for (let q = from; q < QUARTER_COUNT; q++) walk(q + 1, [...cur, q]);
  };
  walk(0, []);
  return out;
}

// 체력 안배: 두 쿼터는 1·3 / 2·4처럼 한 쿼터 쉬고 뛰게(1·4가 차선, 연속
// 두 쿼터는 최후). 세 쿼터는 중간에 한 번 쉬는 쪽(1·2·4, 1·3·4)을 살짝만
// 선호한다 — 빈자리가 한 쿼터에 몰리는 것보다는 덜 중요해서. 작을수록 좋다.
function restPenalty(qs: number[]): number {
  if (qs.length === 2) {
    const gap = qs[1] - qs[0];
    return gap === 2 ? 0 : gap === 3 ? 10 : 40;
  }
  if (qs.length === 3) return qs[2] - qs[0] === 2 ? 3 : 0;
  return 0;
}

// 1순위 포지션마다 "자기 자리"로 보는 슬롯. 쿼터 수는 먼저 이 자리 수를
// 기준으로 같은 포지션끼리 나누고, 남는 자리만 같은 라인 선수가 메운다.
const OWN_SLOTS: Record<PosGroup, string[]> = {
  GK: ["GK"],
  CB: ["LCB", "RCB"],
  WB: ["LB", "RB"],
  DM: ["DM"],
  AM: ["LCM", "RCM"],
  WG: ["LW", "RW"],
  ST: ["ST"],
};

function evenSplit(players: Member[], units: number, counts: Map<number, number>) {
  if (players.length === 0) return;
  const base = Math.floor(units / players.length);
  const extra = units % players.length;
  shuffle(players).forEach((m, i) => {
    counts.set(m.id, Math.min(MAX_AUTO_QUARTERS, base + (i < extra ? 1 : 0)));
  });
}

/**
 * 한 라인(GK·수비·미드필더·공격) 안에서 각자 몇 쿼터를 뛸지 정한다.
 * 1) 1순위 포지션별로 자기 자리 수 × 4쿼터를 그 포지션 인원에게 최대한
 *    고르게 나눈다(인당 최대 MAX_AUTO_QUARTERS).
 * 2) 그래도 남는 그 라인 자리(예: 윙어가 없어 비는 측면)는 같은 라인에서
 *    덜 뛴 사람부터 한 쿼터씩 더 준다 — 역시 최대 MAX_AUTO_QUARTERS까지.
 *    다 차도 남으면 빈칸으로 둔다.
 */
function lineQuarterCounts(players: Member[], lineSlots: number): Map<number, number> {
  const counts = new Map<number, number>();
  for (const pos of Object.keys(OWN_SLOTS) as PosGroup[]) {
    evenSplit(
      players.filter((m) => m.pos1 === pos),
      OWN_SLOTS[pos].length * QUARTER_COUNT,
      counts
    );
  }
  let spare = lineSlots * QUARTER_COUNT - [...counts.values()].reduce((a, b) => a + b, 0);
  while (spare > 0) {
    const open = shuffle(players.filter((m) => (counts.get(m.id) ?? 0) < MAX_AUTO_QUARTERS));
    if (open.length === 0) break;
    const pick = open.sort((x, y) => (counts.get(x.id) ?? 0) - (counts.get(y.id) ?? 0))[0];
    counts.set(pick.id, (counts.get(pick.id) ?? 0) + 1);
    spare--;
  }
  return counts;
}

/**
 * 정해진 쿼터 수대로 각자 어느 쿼터에 뛸지 고른다. 쿼터마다 그 라인 자리
 * 수를 넘지 않게 하면서 (1) 빈자리가 생기면 한 쿼터에 몰리지 않게 — 앞서
 * 배치한 다른 라인의 빈자리(holes)까지 합쳐서 쿼터마다 고르게 퍼뜨리고
 * (2) 체력 안배 패턴을 최대한 지키고 (3) 같은 쿼터에 한 포지션이 자기 자리
 * 수보다 많이 몰려 다른 자리로 밀려나는 일을 줄인다. 인원이 적어 경우의
 * 수가 작으니 가지치기 탐색으로 가장 좋은 배치를 찾는다.
 */
function scheduleLine(
  players: Member[],
  counts: Map<number, number>,
  cap: number,
  holes: number[]
): Map<number, number[]> {
  const order = shuffle(players.filter((m) => (counts.get(m.id) ?? 0) > 0)).sort(
    (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0)
  );
  const options = order.map((m) =>
    shuffle(subsets(counts.get(m.id)!)).sort((a, b) => restPenalty(a) - restPenalty(b))
  );
  const loads = new Array(QUARTER_COUNT).fill(0);
  const posLoads = new Map<PosGroup, number[]>();
  const pick: number[][] = [];
  let best: { score: number; plan: number[][] } | null = null;
  let nodes = 0;

  const dfs = (i: number, penalty: number) => {
    if (++nodes > 30000) return;
    if (best && penalty >= best.score) return;
    if (i === order.length) {
      const spread = loads.reduce((sum, l, q) => sum + (holes[q] + cap - l) ** 2, 0);
      const score = penalty + spread * 10;
      if (!best || score < best.score) best = { score, plan: pick.map((p) => p.slice()) };
      return;
    }
    const pos = order[i].pos1;
    const own = OWN_SLOTS[pos].length;
    if (!posLoads.has(pos)) posLoads.set(pos, new Array(QUARTER_COUNT).fill(0));
    const pl = posLoads.get(pos)!;
    for (const qs of options[i]) {
      if (qs.some((q) => loads[q] >= cap)) continue;
      // 자기 자리가 이미 다 찬 쿼터에 들어가면 다른 자리로 밀려나니 감점
      const displaced = qs.filter((q) => pl[q] >= own).length;
      qs.forEach((q) => {
        loads[q]++;
        pl[q]++;
      });
      pick[i] = qs;
      dfs(i + 1, penalty + restPenalty(qs) + displaced * 15);
      qs.forEach((q) => {
        loads[q]--;
        pl[q]--;
      });
    }
  };
  dfs(0, 0);

  const plan = new Map<number, number[]>();
  const found = best as { score: number; plan: number[][] } | null;
  order.forEach((m, i) => plan.set(m.id, found?.plan[i] ?? []));
  return plan;
}

/**
 * 한 쿼터·한 라인에서 뛸 선수들을 그 라인의 자리에 앉힌다. 1순위 포지션에
 * 맞는 자리 → 2순위 → 같은 라인 순으로, 앞 쿼터와 같은 자리면 조금 더
 * 우선한다(쿼터마다 좌우가 바뀌지 않게). 자리가 남으면 빈칸으로 둔다.
 */
function seatLine(
  slots: SlotDef[],
  players: Member[],
  prevSlot: Map<number, string>
): Map<string, number> {
  let best: { cost: number; seats: Map<string, number> } | null = null;
  const used = new Set<string>();
  const seats = new Map<string, number>();
  const walk = (i: number, cost: number) => {
    if (best && cost >= best.cost) return;
    if (i === players.length) {
      best = { cost, seats: new Map(seats) };
      return;
    }
    const m = players[i];
    for (const slot of slots) {
      if (used.has(slot.id)) continue;
      used.add(slot.id);
      seats.set(slot.id, m.id);
      const moved = prevSlot.has(m.id) && prevSlot.get(m.id) !== slot.id ? 1 : 0;
      walk(i + 1, cost + slotFit(slot.id, m) * 10 + moved);
      used.delete(slot.id);
      seats.delete(slot.id);
    }
  };
  walk(0, 0);
  return (best as { cost: number; seats: Map<string, number> } | null)?.seats ?? new Map();
}

/**
 * 참석자로 1~4쿼터 스쿼드를 자동 배치한다.
 * - 1순위 포지션별로 인당 뛰는 쿼터 수를 최대한 고르게 나누고, 남는
 *   자리는 같은 라인(GK·수비·미드필더·공격)에서 덜 뛴 사람이 메운다.
 * - 두 쿼터를 뛰면 1·3 / 2·4쿼터처럼 쉬어가며 뛰게 한다.
 * - 한 사람당 최대 3쿼터 — 그 라인 인원이 모자라면 남는 자리는 빈칸.
 * - 다른 라인 선수로 빈자리를 메우지 않는다(수비수가 공격 자리에 가는 일 없음).
 */
export function generateSquad(attendees: Member[], formationId?: string | null): SquadData {
  const formation = getFormation(formationId);
  const FORM_SLOTS = formationSlots(formation.id);
  const playQuarters = new Map<number, number[]>();
  // 쿼터별로 지금까지 생긴 빈자리 수 — 자리가 많은 라인부터 배치하면서
  // 다음 라인은 빈자리가 적은 쿼터 쪽에 자기 빈자리를 두게 한다.
  const holes = new Array(QUARTER_COUNT).fill(0);
  for (const line of ["DF", "MF", "FW", "GK"] as SlotCategory[]) {
    const players = attendees.filter((m) => categoryOf(m.pos1) === line);
    const cap = FORM_SLOTS.filter((s) => s.category === line).length;
    const plan = scheduleLine(players, lineQuarterCounts(players, cap), cap, holes);
    const loads = new Array(QUARTER_COUNT).fill(0);
    for (const [id, qs] of plan) {
      playQuarters.set(id, qs);
      qs.forEach((q) => loads[q]++);
    }
    loads.forEach((l, q) => (holes[q] += cap - l));
  }

  const prevSlot = new Map<number, string>();
  const quarters: QuarterSquad[] = [];
  for (let q = 0; q < QUARTER_COUNT; q++) {
    const seat = new Map<string, number>();
    for (const line of LINES) {
      const slots = FORM_SLOTS.filter((s) => s.category === line);
      const players = attendees.filter(
        (m) => categoryOf(m.pos1) === line && playQuarters.get(m.id)?.includes(q)
      );
      for (const [slotId, id] of seatLine(slots, players, prevSlot)) {
        seat.set(slotId, id);
        prevSlot.set(id, slotId);
      }
    }
    const on = new Set(seat.values());
    quarters.push({
      starters: FORM_SLOTS.map((s) => ({ slotId: s.id, memberId: seat.get(s.id) ?? null })),
      bench: attendees.filter((m) => !on.has(m.id)).map((m) => m.id),
    });
  }
  return { quarters, generatedAt: new Date().toISOString(), formation: formation.id };
}

/**
 * 내전(자체 훈련용 2팀 스크리미지)을 위해 참석자를 포지션 균형을 맞춰 두
 * 팀으로 나눈다. 카테고리(수비/미드필더/공격)별로 따로 섞어서 절반씩 두
 * 팀에 번갈아 배정하므로, 인원이 맞으면 양 팀이 비슷한 포지션 구성을 갖는다.
 */
export function splitScrimmageTeams(attendees: Member[]): {
  teamA: Member[];
  teamB: Member[];
} {
  const byCategory = new Map<SlotCategory, Member[]>();
  for (const m of attendees) {
    const cat = categoryOf(m.pos1);
    const list = byCategory.get(cat) ?? [];
    list.push(m);
    byCategory.set(cat, list);
  }

  const teamA: Member[] = [];
  const teamB: Member[] = [];
  for (const list of byCategory.values()) {
    shuffle(list).forEach((m, i) => (i % 2 === 0 ? teamA : teamB).push(m));
  }

  // 카테고리마다는 균형이 맞아도, 홀수 인원 카테고리가 여러 개 겹치면 그
  // 나머지 한 명이 매번 A팀 쪽으로 쌓여서 전체 인원수가 크게 벌어질 수
  // 있다 — 두 팀 인원 차이가 1명을 넘지 않을 때까지 큰 팀에서 작은 팀으로
  // 옮긴다.
  while (teamA.length - teamB.length > 1) teamB.push(teamA.pop()!);
  while (teamB.length - teamA.length > 1) teamA.push(teamB.pop()!);

  return { teamA, teamB };
}

// ---------- 제출 → 승인 → 확정 ----------

export type SquadStatus = "draft" | "submitted" | "confirmed";

export function squadStatus(squad: SquadData | null | undefined): SquadStatus {
  if (!squad) return "draft";
  if (isSquadConfirmed(squad)) return "confirmed";
  return squad.submittedAt ? "submitted" : "draft";
}

// 라인업이 바뀐 스쿼드는 처음부터 다시 제출·승인받아야 한다.
export function asDraft(squad: SquadData): SquadData {
  return {
    ...squad,
    confirmed: false,
    approvedBy: [],
    submittedAt: null,
    submittedBy: null,
    confirmedAt: null,
  };
}

export type SquadAction = "submit" | "withdraw" | "approve" | "unapprove" | "unlock";

export class SquadActionError extends Error {}

/**
 * 스쿼드 상태 전환. memberId는 버튼을 누른 운영진. 규칙에 안 맞으면
 * SquadActionError(사용자에게 보여줄 문구)를 던진다.
 */
export function applySquadAction(
  squad: SquadData,
  action: SquadAction,
  memberId: number
): SquadData {
  const status = squadStatus(squad);
  const approvedBy = squad.approvedBy ?? [];
  switch (action) {
    case "submit":
      if (status !== "draft") throw new SquadActionError("이미 제출된 스쿼드예요.");
      return {
        ...asDraft(squad),
        submittedAt: new Date().toISOString(),
        submittedBy: memberId,
      };
    case "withdraw":
      if (status !== "submitted") throw new SquadActionError("승인 대기 중인 스쿼드가 아니에요.");
      return asDraft(squad);
    case "approve": {
      if (status === "draft") throw new SquadActionError("먼저 스쿼드를 제출해 주세요.");
      if (status === "confirmed") throw new SquadActionError("이미 확정된 스쿼드예요.");
      if (approvedBy.includes(memberId)) return squad;
      const next = { ...squad, approvedBy: [...approvedBy, memberId] };
      return isSquadConfirmed(next) ? { ...next, confirmedAt: new Date().toISOString() } : next;
    }
    case "unapprove":
      if (status !== "submitted") throw new SquadActionError("승인 대기 중일 때만 승인을 취소할 수 있어요.");
      return { ...squad, approvedBy: approvedBy.filter((m) => m !== memberId) };
    case "unlock":
      if (status !== "confirmed") throw new SquadActionError("확정된 스쿼드가 아니에요.");
      return asDraft(squad);
  }
}

/** 선수가 그 슬롯에 얼마나 맞는지: 0 1순위, 1 2순위, 2 같은 라인, 3 다른 라인. */
export function slotFit(slotId: string, member: Member): number {
  const slot = slotInfo(slotId);
  if (!slot) return 3;
  if (slot.accepts.includes(member.pos1)) return 0;
  if (slot.accepts.includes(member.pos2)) return 1;
  if (categoryOf(member.pos1) === slot.category || categoryOf(member.pos2) === slot.category) {
    return 2;
  }
  return 3;
}

/** 4쿼터 동안 선수별 출전 쿼터 수(하프 분할은 0.5). */
export function squadPlayCounts(squad: SquadData): Map<number, number> {
  const counts = new Map<number, number>();
  for (const q of squad.quarters) {
    for (const s of q.starters) {
      const w = s.memberId2 !== undefined ? 0.5 : 1;
      for (const mid of [s.memberId, s.memberId2]) {
        if (mid != null) counts.set(mid, (counts.get(mid) ?? 0) + w);
      }
    }
  }
  return counts;
}

/**
 * 쿼터별 내 자리 — ["CB", "휴식", "LB 전반", "LB 전반→ST 후반"] 같은 목록. 한 쿼터에서
 * 전반과 후반을 서로 다른 자리에서 뛰면 "전반 자리→후반 자리"로 이어서 적는다.
 */
export function memberQuarterRoles(squad: SquadData, memberId: number): string[] {
  return squad.quarters.map((q) => {
    const first: string[] = [];
    const second: string[] = [];
    for (const s of q.starters) {
      const label = slotInfo(s.slotId)?.label ?? s.slotId;
      if (s.memberId === memberId) {
        if (s.memberId2 !== undefined) first.push(`${label} 전반`);
        else first.push(label);
      }
      if (s.memberId2 === memberId) second.push(`${label} 후반`);
    }
    const parts = [...first, ...second];
    return parts.length ? parts.join("→") : "휴식";
  });
}

/** 한 쿼터에서 그 선수가 들어 있는 모든 칸(전반·후반을 따로 뛰면 두 칸). */
export function memberSlotsInQuarter(
  starters: SquadSlotAssign[],
  memberId: number
): { slot: SquadSlotAssign; half: "full" | "first" | "second" }[] {
  const out: { slot: SquadSlotAssign; half: "full" | "first" | "second" }[] = [];
  for (const s of starters) {
    if (s.memberId === memberId) out.push({ slot: s, half: s.memberId2 !== undefined ? "first" : "full" });
    if (s.memberId2 === memberId) out.push({ slot: s, half: "second" });
  }
  return out.sort((a, b) => (a.half === "second" ? 1 : 0) - (b.half === "second" ? 1 : 0));
}

/**
 * 비어 있는 자리만 채운다(직접 손본 자리는 그대로). 그 쿼터 벤치에서 자리에
 * 잘 맞는 포지션 → 지금까지 덜 뛴 선수 순으로 고르고, 다른 라인(수비↔공격)
 * 선수는 넣지 않는다.
 */
export function fillEmptySlots(
  squad: SquadData,
  roster: Member[]
): { squad: SquadData; filled: number } {
  const counts = squadPlayCounts(squad);
  const byId = new Map(roster.map((m) => [m.id, m]));
  let filled = 0;
  const quarters = squad.quarters.map((q) => {
    const starters = q.starters.map((s) => ({ ...s }));
    const used = new Set(
      starters.flatMap((s) => [s.memberId, s.memberId2]).filter((v): v is number => v != null)
    );
    for (const s of starters) {
      if (s.memberId != null || s.memberId2 !== undefined) continue;
      const pick = roster
        .filter((m) => !used.has(m.id) && slotFit(s.slotId, m) <= 2)
        .sort(
          (a, b) =>
            slotFit(s.slotId, a) - slotFit(s.slotId, b) ||
            (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0) ||
            a.name.localeCompare(b.name, "ko")
        )[0];
      if (!pick) continue;
      s.memberId = pick.id;
      used.add(pick.id);
      counts.set(pick.id, (counts.get(pick.id) ?? 0) + 1);
      filled++;
    }
    return { starters, bench: [...byId.keys()].filter((id) => !used.has(id)) };
  });
  return { squad: { ...squad, quarters }, filled };
}

/**
 * 스쿼드를 짠 뒤에 새로 참석한 사람을 반영한다. 이미 짜 놓은(직접 손본 것
 * 포함) 자리는 그대로 두고, 새로 온 사람은 먼저 모든 쿼터 벤치에 넣은 다음
 * 비어 있는 자리 중 같은 라인에 맞는 곳에만 채운다(1순위 → 2순위 → 같은
 * 라인 순, 덜 뛴 사람 먼저, 인당 최대 MAX_AUTO_QUARTERS쿼터). 빈자리가 없으면
 * 벤치에만 남는다. placed는 선발 자리를 하나라도 받은 사람 수.
 */
export function addAttendeesToSquad(
  squad: SquadData,
  newcomers: Member[]
): { squad: SquadData; placed: number } {
  const counts = squadPlayCounts(squad);
  const gotSeat = new Set<number>();
  const newIds = newcomers.map((m) => m.id);
  const quarters = squad.quarters.map((q) => {
    const starters = q.starters.map((s) => ({ ...s }));
    const used = new Set(
      starters.flatMap((s) => [s.memberId, s.memberId2]).filter((v): v is number => v != null)
    );
    for (const s of starters) {
      if (s.memberId != null || s.memberId2 !== undefined) continue;
      const pick = newcomers
        .filter(
          (m) =>
            !used.has(m.id) &&
            (counts.get(m.id) ?? 0) < MAX_AUTO_QUARTERS &&
            slotFit(s.slotId, m) <= 2
        )
        .sort(
          (a, b) =>
            slotFit(s.slotId, a) - slotFit(s.slotId, b) ||
            (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0) ||
            a.name.localeCompare(b.name, "ko")
        )[0];
      if (!pick) continue;
      s.memberId = pick.id;
      used.add(pick.id);
      counts.set(pick.id, (counts.get(pick.id) ?? 0) + 1);
      gotSeat.add(pick.id);
    }
    const bench = [...new Set([...q.bench, ...newIds])].filter((id) => !used.has(id));
    return { starters, bench };
  });
  return { squad: { ...squad, quarters }, placed: gotSeat.size };
}

/**
 * 스쿼드의 포메이션을 바꾼다. 쿼터마다 지금 필드에 있는 선수를 새 포메이션의 자리에 다시
 * 앉힌다: 같은 자리 id(예: GK, LB, ST)는 그대로 두고, 나머지는 포지션이 잘 맞는 자리부터
 * (1순위 → 2순위 → 같은 라인 → 그 밖) 채운다. 자리가 모자라 못 앉은 선수는 벤치로, 못 채운 자리는
 * 빈칸으로 남는다(운영진이 "빈 자리 채우기"로 채운다). 전·후반을 나눈 자리는 풀리고, 그 두 선수는
 * 일반 선수로 다시 앉는다. 확정·승인은 asDraft로 초기화한다.
 */
export function convertSquadFormation(
  squad: SquadData,
  formationId: string,
  roster: Member[]
): SquadData {
  const target = formationSlots(formationId);
  const targetIds = new Set(target.map((t) => t.id));
  const byId = new Map(roster.map((m) => [m.id, m]));
  const quarters: QuarterSquad[] = squad.quarters.map((q) => {
    const assigned = new Map<string, number>(); // 새 자리 id -> 선수
    const placed = new Set<number>();
    const field: { id: number; from: string }[] = [];
    for (const st of q.starters) {
      if (st.memberId != null) field.push({ id: st.memberId, from: st.slotId });
      if (st.memberId2 != null) field.push({ id: st.memberId2, from: st.slotId });
    }
    // 1) 같은 자리 id는 그대로 둔다(나눈 자리는 앞선 선수 한 명만).
    for (const f of field) {
      if (targetIds.has(f.from) && !assigned.has(f.from) && !placed.has(f.id)) {
        assigned.set(f.from, f.id);
        placed.add(f.id);
      }
    }
    // 2) 남은 선수는 맞는 정도가 높은 짝부터 차례로(0: 1순위, 1: 2순위, 2: 같은 라인).
    const rest = field.filter((f) => !placed.has(f.id));
    const pairs: { slotId: string; id: number; fit: number; order: number }[] = [];
    for (const t of target) {
      if (assigned.has(t.id)) continue;
      for (const f of rest) {
        const m = byId.get(f.id);
        const fit = m ? slotFit(t.id, m) : 3;
        // 필드에 있던 선수는 포지션이 안 맞아도(fit 3) 빈자리에 앉힌다 — 선발이 줄지 않게. 다만
        // 골키퍼 자리는 GK가 아닌 선수로 메우지 않는다.
        if (fit === 3 && t.category === "GK") continue;
        pairs.push({ slotId: t.id, id: f.id, fit, order: slotOrder(t.id) });
      }
    }
    pairs.sort((a, b) => a.fit - b.fit || a.order - b.order);
    for (const pr of pairs) {
      if (assigned.has(pr.slotId) || placed.has(pr.id)) continue;
      assigned.set(pr.slotId, pr.id);
      placed.add(pr.id);
    }
    const benchExtra = rest.filter((f) => !placed.has(f.id)).map((f) => f.id);
    return {
      starters: target.map((t) => ({ slotId: t.id, memberId: assigned.get(t.id) ?? null })),
      bench: [...new Set([...q.bench, ...benchExtra])].filter((id) => !placed.has(id)),
    };
  });
  return { ...asDraft(squad), formation: formationId, quarters };
}

/** 스쿼드에서 한 선수를 빼낸다(자리는 빈칸, 벤치·승인 목록에서도 제외). */
export function withoutMember(squad: SquadData, memberId: number): SquadData {
  const drop = (id: number | null | undefined) => (id === memberId ? null : (id ?? null));
  return {
    ...squad,
    quarters: squad.quarters.map((q) => ({
      starters: q.starters.map((s) =>
        s.memberId2 !== undefined
          ? { ...s, memberId: drop(s.memberId), memberId2: drop(s.memberId2) }
          : { ...s, memberId: drop(s.memberId) }
      ),
      bench: q.bench.filter((id) => id !== memberId),
    })),
    ...(squad.approvedBy ? { approvedBy: squad.approvedBy.filter((id) => id !== memberId) } : {}),
  };
}
