import { revalidatePath } from "next/cache";
import { createFollowUp } from "@/lib/follow-up-service";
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
export async function POST(request) {
  if (!(await getAdminSession())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const leadId =
      typeof body.leadId === "string" ? body.leadId.trim() : "";

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const notes =
      typeof body.notes === "string" ? body.notes.trim() : "";

    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : "";

    const dueAt = new Date(body.dueAt);

    if (!leadId) {
      return NextResponse.json(
        { error: "Please select a lead" },
        { status: 400 }
      );
    }

    if (!title || title.length > 150) {
      return NextResponse.json(
        { error: "Title is required and must be under 150 characters" },
        { status: 400 }
      );
    }

    if (!body.dueAt || Number.isNaN(dueAt.getTime())) {
      return NextResponse.json(
        { error: "Please provide a valid date and time" },
        { status: 400 }
      );
    }

    if (notes.length > 2000) {
      return NextResponse.json(
        { error: "Notes must be under 2000 characters" },
        { status: 400 }
      );
    }

    const followUp = await createFollowUp({
      leadId,
      title,
      notes,
      dueAt,
      agentId,
    });

    if (!followUp) {
      return NextResponse.json(
        { error: "Selected lead was not found" },
        { status: 404 }
      );
    }

    revalidatePath("/admin/follow-ups");
    revalidatePath("/admin");
    revalidatePath(`/admin/leads/${leadId}`);

    return NextResponse.json(followUp, { status: 201 });
  } catch (error) {
    if (error.message === "Selected agent not found") {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    console.error("[ALL FOLLOW-UPS POST]", error);

    return NextResponse.json(
      { error: "Failed to create follow-up" },
      { status: 500 }
    );
  }
}