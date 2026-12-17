
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-guard";
import { updateFollowUpStatus } from "@/lib/follow-up-service";

const VALID_STATUSES = ["COMPLETED", "CANCELLED"];

export async function PATCH(request, { params }) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: "Invalid follow-up status" },
        { status: 400 }
      );
    }

    const followUp = await updateFollowUpStatus(id, body.status);

    if (!followUp) {
      return NextResponse.json(
        { error: "Follow-up not found" },
        { status: 404 }
      );
    }

    revalidatePath(`/admin/leads/${followUp.leadId}`);
    revalidatePath("/admin");

    return NextResponse.json(followUp);
  } catch (error) {
    console.error("[FOLLOW-UPS PATCH]", error);
    return NextResponse.json(
      { error: "Failed to update follow-up" },
      { status: 500 }
    );
  }
}
