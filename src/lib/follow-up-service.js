
import { prisma } from "@/lib/prisma";

export async function getLeadFollowUps(leadId) {
  return prisma.followUp.findMany({
    where: { leadId },
    orderBy: { dueAt: "asc" },
  });
}

export async function createFollowUp({ leadId, title, notes, dueAt }) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { id: true },
  });

  if (!lead) return null;

  return prisma.followUp.create({
    data: {
      leadId,
      title,
      notes: notes || null,
      dueAt,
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
  });
}

