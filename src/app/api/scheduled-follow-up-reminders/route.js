import { handleSchedule } from "@vercel/schedules";
import { processFollowUpReminders } from "@/lib/follow-up-reminder-service";

export const POST = handleSchedule(async (metadata) => {
  console.log(
    `[FOLLOW-UP SCHEDULE] ${metadata.name} | ${metadata.executionId}`
  );

  const results = await processFollowUpReminders();

  console.log("[FOLLOW-UP SCHEDULE RESULT]", results);
});