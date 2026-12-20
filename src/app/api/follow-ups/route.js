
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-guard";
import { getAllFollowUps } from "@/lib/follow-up-service";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const followUps = await getAllFollowUps();

    return NextResponse.json(followUps);
  } catch (error) {
    console.error("[ALL FOLLOW-UPS GET]", error);

    return NextResponse.json(
      { error: "Failed to retrieve follow-ups" },
      { status: 500 }
    );
  }
}
