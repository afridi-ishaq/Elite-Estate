
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-guard";
import {
  getLeadFollowUps,
  createFollowUp,
} from "@/lib/follow-up-service";

export async function GET(request, { params }) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const followUps = await getLeadFollowUps(id);

    return NextResponse.json(followUps);
  } catch (error) {
    console.error("[FOLLOW-UPS GET]", error);
    return NextResponse.json(
      { error: "Failed to retrieve follow-ups" },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const dueAt = new Date(body.dueAt);
    const agentId =
      typeof body.agentId === "string" ? body.agentId.trim() : "";

    if (!title || title.length > 150) {
      return NextResponse.json(
        { error: "Title is required and must be under 150 characters" },
        { status: 400 }
      );
    }

    if (!body.dueAt || Number.isNaN(dueAt.getTime())) {
      return NextResponse.json(
        { error: "A valid due date is required" },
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
      leadId: id,
      title,
      notes,
      dueAt,
      agentId,
    });

    if (!followUp) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 }
      );
    }

    revalidatePath(`/admin/leads/${id}`);
    revalidatePath("/admin");

    return NextResponse.json(followUp, { status: 201 });
  } catch (error) {
    if (error.message === "Selected agent not found") {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    console.error("[FOLLOW-UPS POST]", error);
    return NextResponse.json(
      { error: "Failed to create follow-up" },
      { status: 500 }
    );
  }
}
