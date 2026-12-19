"use client";

import { useState } from "react";

const inputClass =
  "w-full rounded-xl border border-gray-300 p-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getFollowUpState = (followUp) => {
  if (followUp.status === "COMPLETED") return "COMPLETED";
  if (followUp.status === "CANCELLED") return "CANCELLED";

  return new Date(followUp.dueAt) < new Date() ? "OVERDUE" : "PENDING";
};

const statusStyles = {
  PENDING: "bg-blue-50 text-blue-700",
  OVERDUE: "bg-red-50 text-red-700",
  COMPLETED: "bg-green-50 text-green-700",
  CANCELLED: "bg-gray-100 text-gray-600",
};

export default function FollowUpManager({ leadId,
  initialFollowUps = [],
  agents = [], }) {
  const [followUps, setFollowUps] = useState(initialFollowUps);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [form, setForm] = useState({
    title: "",
    dueAt: "",
    notes: "",
    agentId: "",
  });

  const handleChange = (e) => {
    setForm((current) => ({
      ...current,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const res = await fetch(`/api/leads/${leadId}/follow-ups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          notes: form.notes.trim(),
          dueAt: new Date(form.dueAt).toISOString(),
           agentId: form.agentId || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not create follow-up.");
      }

      setFollowUps((current) => [...current, data]);
      setForm({
  title: "",
  dueAt: "",
  notes: "",
  agentId: "",
});
    } catch (error) {
      console.error(error);
      alert(error.message || "Could not schedule follow-up.");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      setUpdatingId(id);

      const res = await fetch(`/api/follow-ups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not update follow-up.");
      }

      setFollowUps((current) =>
        current.map((item) => (item.id === id ? data : item))
      );
    } catch (error) {
      console.error(error);
      alert(error.message || "Could not update follow-up.");
    } finally {
      setUpdatingId(null);
    }
  };

  const sortedFollowUps = [...followUps].sort(
    (a, b) => new Date(a.dueAt) - new Date(b.dueAt)
  );

  const activeFollowUps = sortedFollowUps.filter(
    (item) => item.status === "PENDING"
  );

  const historyFollowUps = sortedFollowUps
    .filter((item) => item.status !== "PENDING")
    .reverse();

  const renderFollowUp = (item) => {
    const state = getFollowUpState(item);
    const isUpdating = updatingId === item.id;

    return (
      <div
        key={item.id}
        className="rounded-xl border border-gray-200 p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-semibold text-gray-900">
                {item.title}
              </h4>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[state]}`}
              >
                {state}
              </span>
            </div>

            <p className="mt-2 text-sm text-gray-600">
              Due: {formatDate(item.dueAt)}
            </p>

            <p className="mt-2 text-sm text-gray-600">
  Assigned agent: {item.agent?.name || "Unassigned"}
  {item.agent?.phone ? ` · ${item.agent.phone}` : ""}
</p>

            {item.notes && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                {item.notes}
              </p>
            )}

            {item.completedAt && (
              <p className="mt-2 text-xs text-green-700">
                Completed: {formatDate(item.completedAt)}
              </p>
            )}
          </div>

          {item.status === "PENDING" && (
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() =>
                  handleStatusChange(item.id, "COMPLETED")
                }
                disabled={isUpdating}
                className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-100 disabled:opacity-50"
              >
                {isUpdating ? "Updating..." : "Complete"}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleStatusChange(item.id, "CANCELLED")
                }
                disabled={isUpdating}
                className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-200 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-gray-900">
          Follow-up Reminders
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Schedule and track your next actions for this lead.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Follow-up title
          </label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Call client about property visit"
            maxLength={150}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Date and time
          </label>
          <input
            type="datetime-local"
            name="dueAt"
            value={form.dueAt}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <div>
  <label className="mb-1.5 block text-sm font-medium text-gray-700">
    Assigned Agent
  </label>

  <select
    name="agentId"
    value={form.agentId}
    onChange={handleChange}
    className={inputClass}
  >
    <option value="">Unassigned</option>

    {agents.map((agent) => (
      <option key={agent.id} value={agent.id}>
        {agent.name} {agent.phone ? `(${agent.phone})` : "(No phone number)"}
      </option>
    ))}
  </select>
</div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Notes (optional)
          </label>
          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            placeholder="Add details about this follow-up..."
            rows={3}
            maxLength={2000}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#0F4C5C] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Scheduling..." : "Schedule Follow-up"}
        </button>
      </form>

      <div className="my-6 border-t border-gray-100" />

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">
            Upcoming Follow-ups
          </h3>
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
            {activeFollowUps.length}
          </span>
        </div>

        {activeFollowUps.length > 0 ? (
          <div className="space-y-3">
            {activeFollowUps.map(renderFollowUp)}
          </div>
        ) : (
          <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            No pending follow-ups. Schedule one above.
          </p>
        )}
      </div>

      {historyFollowUps.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 font-semibold text-gray-900">
            Follow-up History
          </h3>

          <div className="space-y-3">
            {historyFollowUps.map(renderFollowUp)}
          </div>
        </div>
      )}
    </section>
  );
}