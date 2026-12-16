
import { getPropertyById } from "@/lib/property-service";
import { getAgents } from "@/lib/agent-service";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import EditPropertyForm from "@/components/admin/EditPropertyForm";

export default async function EditPropertyPage({ params }) {
  const { id } = await params;

  const property = await getPropertyById(id);

  if (!property) {
    redirect("/admin/properties");
  }

  const agents = await getAgents();

  const agentOptions = agents.map((agent) => ({
    id: agent.id,
    name: agent.name,
  }));

  return (
    <main className="min-h-screen bg-slate-50 pt-28 pb-20 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/admin/properties"
            className="inline-flex items-center text-sm font-medium text-slate-600 transition-colors hover:text-[#0F4C5C]"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Properties
          </Link>

          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
            ID: {id}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl shadow-slate-200/50">
          <div className="bg-gradient-to-r from-[#0F4C5C] to-[#136175] px-8 py-6 text-white">
            <h1 className="text-2xl font-bold tracking-tight">
              Edit Property
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Update property details, manage images and choose your cover.
            </p>
          </div>

          <div className="p-8">
            <EditPropertyForm
              property={property}
              agents={agentOptions}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
