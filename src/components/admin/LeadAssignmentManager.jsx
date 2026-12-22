
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserRound,
  Phone,
  Users,
  ArrowRightLeft,
  Clock,
  CheckCircle2,
} from "lucide-react";

export default function LeadAssignmentManager({
  leadId,
  currentAgent,
  assignmentHistory = [],
  agents = [],
}) {
  const router = useRouter();
  const [selectedAgentId, setSelectedAgentId] = useState(
    currentAgent?.id || ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleAssignment() {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/assignments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          leadId,
          agentId: selectedAgentId || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Assignment failed");
      }

      setSuccess("Lead assignment updated successfully.");
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  const hasChanged = selectedAgentId !== (currentAgent?.id || "");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C]">
          <Users size={20} />
        </div>
        <div>
          <h2 className="font-bold text-slate-800">Lead Assignment</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Manage the agent responsible for this lead
          </p>
        </div>
      </div>

      <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">
          Currently Assigned Agent
        </p>

        {currentAgent ? (
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C]">
              <UserRound size={21} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-slate-800">
                {currentAgent.name}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                <Phone size={14} />
                {currentAgent.phone || "No phone number"}
              </p>
              {currentAgent.city && (
                <p className="mt-1 text-xs text-slate-500">
                  {currentAgent.city}
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm font-medium text-amber-600">
            This lead is currently unassigned.
          </p>
        )}
      </div>

      <div className="space-y-3">
        <label
          htmlFor="assignment-agent"
          className="block text-sm font-semibold text-slate-700"
        >
          Assign or reassign agent
        </label>

        <select
          id="assignment-agent"
          value={selectedAgentId}
          onChange={(e) => setSelectedAgentId(e.target.value)}
          disabled={saving}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/10"
        >
          <option value="">Unassigned</option>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
              {agent.isAvailable ? " (Available)" : " (Unavailable)"}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleAssignment}
          disabled={saving || !hasChanged}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C5C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#136175] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowRightLeft size={16} />
          {saving ? "Updating..." : "Update Assignment"}
        </button>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle2 size={16} />
            {success}
          </p>
        )}
      </div>

      <div className="mt-7 border-t border-slate-100 pt-5">
        <div className="mb-4 flex items-center gap-2">
          <Clock size={17} className="text-[#0F4C5C]" />
          <h3 className="text-sm font-bold text-slate-800">
            Assignment History
          </h3>
        </div>

        {assignmentHistory.length > 0 ? (
          <ol className="space-y-4">
            {assignmentHistory.map((item) => (
              <li
                key={item.id}
                className="border-l-2 border-[#D9C7A7] pl-4"
              >
                <p className="text-sm font-semibold text-slate-800">
                  {item.agent?.name || "Unassigned"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.reason === "AUTO"
                    ? "Automatic assignment"
                    : "Manual assignment"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  By: {item.assignedBy || "System"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(item.createdAt).toLocaleString("en-GB")}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-500">
            No assignment history available.
          </p>
        )}
      </div>
    </section>
  );
}
