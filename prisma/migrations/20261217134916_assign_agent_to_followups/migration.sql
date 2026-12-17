-- AlterTable
ALTER TABLE "FollowUp" ADD COLUMN     "agentId" TEXT;

-- CreateIndex
CREATE INDEX "FollowUp_agentId_idx" ON "FollowUp"("agentId");

-- AddForeignKey
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
