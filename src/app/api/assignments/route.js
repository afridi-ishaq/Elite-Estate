
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const leadId =
      typeof body.leadId === "string" ? body.leadId.trim() : "";

    const agentId =
      typeof body.agentId === "string" && body.agentId.trim()
        ? body.agentId.trim()
        : null;

    if (!leadId) {
      return NextResponse.json(
        { error: "Lead ID is required" },
        { status: 400 }
      );
    }

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      select: {
        id: true,
        assignedAgentId: true,
      },
    });

    if (!lead) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 }
      );
    }

    if (lead.assignedAgentId === agentId) {
      return NextResponse.json(
        { error: "This lead is already assigned to this agent" },
        { status: 400 }
      );
    }

    if (agentId) {
      const agent = await prisma.agent.findUnique({
        where: { id: agentId },
        select: { id: true },
      });

      if (!agent) {
        return NextResponse.json(
          { error: "Selected agent not found" },
          { status: 404 }
        );
      }
    }

    const assignedBy =
      session.user.email ||
      session.user.name ||
      session.user.id ||
      "ADMIN";

    const result = await prisma.$transaction(async (tx) => {
      const updatedLead = await tx.lead.update({
        where: { id: leadId },
        data: { assignedAgentId: agentId },
      });

      const assignment = await tx.leadAssignment.create({
        data: {
          leadId,
          agentId,
          assignedBy,
          reason: "MANUAL",
        },
        include: {
          agent: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
        },
      });

      return { updatedLead, assignment };
    });

    revalidatePath("/admin/assignments");
    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${leadId}`);
    revalidatePath("/admin");

    return NextResponse.json({
      success: true,
      lead: result.updatedLead,
      assignment: result.assignment,
    });
  } catch (error) {
    console.error("[MANUAL LEAD ASSIGNMENT]", error);

    return NextResponse.json(
      { error: "Failed to assign lead" },
      { status: 500 }
    );
  }
}
