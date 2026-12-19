import { prisma } from "@/lib/prisma";
import { scoreLead } from "@/lib/ai-service";
import { sendHotLeadAlert } from "@/lib/whatsapp-service";

export async function getLeads() {
  return await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
  });
}



export async function getLeadById(id) {
  return await prisma.lead.findUnique({
    where: { id },
    include: {
      activities: {
        orderBy: { createdAt: "desc" },
      },
      followUps: {
        orderBy: { dueAt: "desc" },
        include: {
          agent: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
        },
      },
    },
  });
}



export async function createLead(data) {
  const numericBudget =
    data.budget === null ||
    data.budget === undefined ||
    data.budget === ""
      ? null
      : Number(data.budget);

  return await prisma.lead.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      message: data.message || null,
      city: data.city || null,

      budget: Number.isFinite(numericBudget)
        ? numericBudget
        : null,

      budgetRange: data.budgetRange || null,

      propertyType: data.propertyType || null,
      source: data.source || "WEBSITE",
      facebookLeadId: data.facebookLeadId || null,

      activities: {
        create: {
          type: "CREATED",
          note: `Lead created via ${data.source || "WEBSITE"}`,
        },
      },
    },
  });
}

export async function updateLeadStatus(id, newStatus) {
  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) throw new Error("Lead not found");
  if (lead.status === newStatus) return lead;

  const [updated] = await prisma.$transaction([
    prisma.lead.update({
      where: { id },
      data: { status: newStatus },
    }),
    prisma.leadActivity.create({
      data: {
        leadId: id,
        type: "STATUS_CHANGED",
        fromStatus: lead.status,
        toStatus: newStatus,
      },
    }),
  ]);

  return updated;
}

export async function updateLeadNotes(id, notes) {
  const [updated] = await prisma.$transaction([
    prisma.lead.update({
      where: { id },
      data: { notes },
    }),
    prisma.leadActivity.create({
      data: {
        leadId: id,
        type: "NOTE_UPDATED",
        note: "Notes updated",
      },
    }),
  ]);

  return updated;
}

export async function analyzeLead(id) {
  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) throw new Error("Lead not found");

  const result = await scoreLead(lead);

  const [updated] = await prisma.$transaction([
    prisma.lead.update({
      where: { id },
      data: {
        aiScore: result.score,
        aiTemperature: result.temperature,
        aiSummary: result.summary,
        aiRecommendation: result.recommendation,
        aiAnalyzedAt: new Date(),
      },
    }),
    prisma.leadActivity.create({
      data: {
        leadId: id,
        type: "AI_ANALYZED",
        note: `AI analysis: ${result.temperature} lead (score ${result.score})`,
      },
    }),
  ]);

  // WhatsApp alert for HOT leads, once per lead.
  // A failure here must never break the analysis itself.

  // WhatsApp alert for HOT leads, once per lead.
  console.log("[LEAD ANALYSIS]", {
    leadId: id,
    score: updated.aiScore,
    temperature: updated.aiTemperature,
    alreadyAlerted: Boolean(updated.whatsappAlertedAt),
  });

  if (updated.aiTemperature === "HOT" && !updated.whatsappAlertedAt) {
    try {
      console.log("[WHATSAPP] Attempting HOT lead alert:", id);

      const result = await sendHotLeadAlert(updated);

      console.log("[WHATSAPP] Meta accepted alert:", {
        leadId: id,
        messageId: result?.messages?.[0]?.id,
      });

      await prisma.$transaction([
        prisma.lead.update({
          where: { id },
          data: { whatsappAlertedAt: new Date() },
        }),
        prisma.leadActivity.create({
          data: {
            leadId: id,
            type: "WHATSAPP_ALERT",
            note: "HOT lead alert accepted by WhatsApp API",
          },
        }),
      ]);
    } catch (err) {
      console.error("[WHATSAPP] Alert failed for lead:", id);
      console.error("[WHATSAPP] Error details:", err);
    }
  }


  return updated;
}