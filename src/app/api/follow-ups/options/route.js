import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-guard";
import { getLeads } from "@/lib/lead-service";
import { getAgents } from "@/lib/agent-service";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const [leads, agents] = await Promise.all([
      getLeads(),
      getAgents(),
    ]);

    return NextResponse.json({
      leads: leads.map((lead) => ({
        id: lead.id,
        name: lead.name,
        phone: lead.phone,
        city: lead.city,
        budgetRange: lead.budgetRange,
        propertyType: lead.propertyType,
      })),
      agents: agents.map((agent) => ({
        id: agent.id,
        name: agent.name,
        phone: agent.phone,
      })),
    });
  } catch (error) {
    console.error("[FOLLOW-UP OPTIONS GET]", error);

    return NextResponse.json(
      { error: "Failed to load leads and agents" },
      { status: 500 }
    );
  }
}