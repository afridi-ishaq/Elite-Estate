-- CreateEnum
CREATE TYPE "FollowUpReminderStatus" AS ENUM ('PENDING', 'SENDING', 'SENT', 'FAILED');

-- AlterTable
ALTER TABLE "FollowUp" ADD COLUMN     "reminderAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reminderClaimedAt" TIMESTAMP(3),
ADD COLUMN     "reminderError" TEXT,
ADD COLUMN     "reminderMessageId" TEXT,
ADD COLUMN     "reminderSentAt" TIMESTAMP(3),
ADD COLUMN     "reminderStatus" "FollowUpReminderStatus" NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "FollowUp_reminderStatus_dueAt_idx" ON "FollowUp"("reminderStatus", "dueAt");
