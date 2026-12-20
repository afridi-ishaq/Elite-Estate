
import { getAdminSession } from "@/lib/admin-guard";
import { redirect } from "next/navigation";
import { getAllFollowUps } from "@/lib/follow-up-service";
import FollowUpsDashboard from "@/components/admin/FollowUpsDashboard";

export const dynamic = "force-dynamic";

export default async function AdminFollowUpsPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/login");
  }

  const followUps = await getAllFollowUps();

  return <FollowUpsDashboard initialFollowUps={followUps} />;
}
