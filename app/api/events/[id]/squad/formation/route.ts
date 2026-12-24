import { requireAdmin } from "@/lib/auth";
import { listMembers, mutateEventSquad } from "@/lib/db";
import {
  convertSquadFormation,
  isFormationId,
  SquadActionError,
  squadStatus,
} from "@/lib/squad";

// 스쿼드의 포메이션을 바꾼다(운영진). 지금 필드에 있는 선수를 새 포메이션 자리에 다시 앉히고,
// 제출·승인은 작성 중으로 되돌린다. ?team=B는 내전 모드 B팀 스쿼드.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ error: "스쿼드는 운영진만 고칠 수 있어요." }, { status: 403 });
  }
  const team = new URL(request.url).searchParams.get("team") === "B" ? "B" : "A";
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  if (!isFormationId(body?.formation)) {
    return Response.json({ error: "포메이션을 골라 주세요." }, { status: 400 });
  }
  const formation: string = body.formation;
  const roster = await listMembers(admin.teamId);
  try {
    const result = await mutateEventSquad(
      admin.teamId,
      Number(id),
      team === "B" ? "scrimmageSquad" : "squad",
      (cur) => {
        if (!cur) throw new SquadActionError("스쿼드가 없어요. 먼저 스쿼드를 만들어 주세요.");
        if (squadStatus(cur) === "confirmed") {
          throw new SquadActionError("확정된 스쿼드예요. 고치려면 먼저 확정을 해제해 주세요.");
        }
        return convertSquadFormation(cur, formation, roster);
      }
    );
    if (!result?.after) return Response.json({ error: "일정을 찾을 수 없어요." }, { status: 404 });
    return Response.json({ squad: result.after });
  } catch (e) {
    if (e instanceof SquadActionError) return Response.json({ error: e.message }, { status: 409 });
    throw e;
  }
}
