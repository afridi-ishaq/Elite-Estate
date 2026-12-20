
import { prisma } from "@/lib/prisma";

export async function getLeadFollowUps(leadId) {
  return prisma.followUp.findMany({
    where: { leadId },
    include: {
      agent: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
    },
    orderBy: { dueAt: "asc" },
  });
}

export async function createFollowUp({
  leadId,
  title,
  notes,
  dueAt,
  agentId,
}) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { id: true },
  });

  if (!lead) return null;

  if (agentId) {
    const agent = await prisma.agent.findUnique({
      where: { id: agentId },
      select: { id: true },
    });

    if (!agent) {
      throw new Error("Selected agent not found");
    }
  }

  return prisma.followUp.create({
    data: {
      leadId,
      title,
      notes: notes || null,
      dueAt,
      agentId: agentId || null,
    },
    include: {
  lead: {
    select: {
      id: true,
      name: true,
      phone: true,
      city: true,
      budget: true,
      propertyType: true,
    },
  },
  agent: {
    select: {
      id: true,
      name: true,
      phone: true,
    },
  },
},
  });
}

export async function updateFollowUpStatus(id, status) {
  const followUp = await prisma.followUp.findUnique({
    where: { id },
  });

  if (!followUp) return null;

  return prisma.followUp.update({
    where: { id },
    data: {
      status,
      completedAt: status === "COMPLETED" ? new Date() : null,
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
}


export async function getAllFollowUps() {
  return prisma.followUp.findMany({
    include: {
      lead: {
        select: {
          id: true,
          name: true,
          phone: true,
          city: true,
          budget: true,
          propertyType: true,
        },
      },
      agent: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
    },
    orderBy: {
      dueAt: "asc",
    },
  });
}
