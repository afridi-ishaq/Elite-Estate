import { prisma } from "@/lib/prisma";
import { sendFollowUpReminder } from "@/lib/whatsapp-service";

const REMINDER_WINDOW_MINUTES = 60;

export async function processFollowUpReminders() {
  const now = new Date();
  const windowEnd = new Date(
    now.getTime() + REMINDER_WINDOW_MINUTES * 60 * 1000
  );

  const followUps = await prisma.followUp.findMany({
    where: {
      status: "PENDING",
      reminderStatus: "PENDING",
      dueAt: {
        gt: now,
        lte: windowEnd,
      },
    },
    include: {
      agent: true,
      lead: true,
    },
    orderBy: {
      dueAt: "asc",
    },
  });

  const results = {
    checked: followUps.length,
    sent: 0,
    failed: 0,
    skipped: 0,
  };

  for (const followUp of followUps) {
    const claim = await prisma.followUp.updateMany({
      where: {
        id: followUp.id,
        status: "PENDING",
        reminderStatus: "PENDING",
      },
      data: {
        reminderStatus: "SENDING",
        reminderAttempts: {
          increment: 1,
        },
        reminderClaimedAt: new Date(),
      },
    });

    if (claim.count !== 1) {
      results.skipped++;
      continue;
    }

    try {
      const response = await sendFollowUpReminder(followUp);
      const messageId = response.messages?.[0]?.id || null;

      await prisma.followUp.update({
        where: {
          id: followUp.id,
        },
        data: {
          reminderStatus: "SENT",
          reminderSentAt: new Date(),
          reminderMessageId: messageId,
          reminderError: null,
          reminderClaimedAt: null,
        },
      });

      results.sent++;
    } catch (error) {
      console.error(
        `[FOLLOW-UP REMINDER] ${followUp.id}:`,
        error
      );

      await prisma.followUp.update({
        where: {
          id: followUp.id,
        },
        data: {
          reminderStatus: "FAILED",
          reminderError: String(error.message || error).slice(0, 1000),
          reminderClaimedAt: null,
        },
      });

      results.failed++;
    }
  }

  console.log("[FOLLOW-UP REMINDERS]", results);

  return results;
}