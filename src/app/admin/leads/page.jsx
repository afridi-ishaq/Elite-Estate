export const dynamic = "force-dynamic";

import Link from "next/link";
import Container from "@/components/Container";
import { getLeads } from "@/lib/lead-service";
import { SOURCE_LABELS } from "@/lib/lead-constants";

const TEMP_STYLES = {
  HOT: { dot: "bg-red-500", text: "text-red-700", label: "Hot" },
  WARM: { dot: "bg-amber-500", text: "text-amber-700", label: "Warm" },
  COLD: { dot: "bg-blue-500", text: "text-blue-700", label: "Cold" },
};

const TEMP_FALLBACK = {
  dot: "bg-gray-400",
  text: "text-gray-700",
  label: "Score",
};

const VIEWS = [
  { key: "all", label: "All leads", match: () => true },
  { key: "hot", label: "Hot", match: (l) => l.aiTemperature === "HOT" },
  { key: "unassigned", label: "Unassigned", match: (l) => !l.assignedAgent?.id },
  { key: "unscored", label: "Not scored", match: (l) => l.aiScore == null },
];

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89B3C]";

const leadHref = (id) => `/admin/leads/${id}`;

const first = (value) => (Array.isArray(value) ? value[0] : value);

const formatStatus = (status) =>
  status
    ? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ")
    : "No status";

const sourceLabel = (source) => SOURCE_LABELS[source] || source || "Unknown";

function ScoreBadge({ lead }) {
  if (lead.aiScore == null) {
    return <span className="text-sm text-gray-500">Not scored</span>;
  }
  const temp = TEMP_STYLES[lead.aiTemperature] || TEMP_FALLBACK;
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm font-semibold ${temp.text}`}
    >
      <span className={`h-2 w-2 rounded-full ${temp.dot}`} aria-hidden="true" />
      {temp.label}
      <span className="tabular-nums">{lead.aiScore}</span>
      <span className="sr-only">AI score</span>
    </span>
  );
}

function StatusBadge({ status }) {
  return (
    <span className="inline-block whitespace-nowrap rounded-md border border-[#D9C7A7] bg-[#D9C7A7]/20 px-2 py-1 text-xs font-medium text-[#0F4C5C]">
      {formatStatus(status)}
    </span>
  );
}

function Agent({ agent }) {
  if (!agent?.id) {
    return (
      <span className="text-sm font-medium text-amber-700">Unassigned</span>
    );
  }
  return (
    <div>
      <p className="text-sm font-medium text-gray-900">
        {agent.name || "Unnamed agent"}
      </p>
      <p className="text-sm text-gray-500">{agent.phone || "No phone"}</p>
    </div>
  );
}

export default async function AdminLeadsPage({ searchParams }) {
  const params = (await searchParams) || {};
  const query = (first(params.q) ?? "").trim();
  const view = VIEWS.find((v) => v.key === first(params.view)) || VIEWS[0];

  const allLeads = await getLeads();
  const needle = query.toLowerCase();
  const searched = needle
    ? allLeads.filter((l) =>
        [l.name, l.email, l.phone].some((value) =>
          value?.toLowerCase().includes(needle)
        )
      )
    : allLeads;
  const leads = searched.filter((l) => view.match(l));

  const counts = Object.fromEntries(
    VIEWS.map((v) => [v.key, searched.filter((l) => v.match(l)).length])
  );

  const viewHref = (key) => ({
    pathname: "/admin/leads",
    query: {
      ...(key !== "all" && { view: key }),
      ...(query && { q: query }),
    },
  });

  return (
    <main className="min-h-screen pb-24 pt-24 md:pt-32">
      <Container>
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#0F4C5C]">Leads</h1>
            <p className="mt-1 text-gray-600">
              Track, assign and follow up on your enquiries.
            </p>
          </div>
          <Link
            href="/admin/leads/new"
            aria-label="Add a new lead"
            className={`inline-flex items-center justify-center rounded-lg bg-[#0F4C5C] px-5 py-3 font-semibold text-white hover:bg-[#0b3a46] ${FOCUS}`}
          >
            Add lead
          </Link>
        </header>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <nav
            aria-label="Filter leads"
            className="flex overflow-x-auto border-b border-gray-200 px-2"
          >
            {VIEWS.map((v) => {
              const active = v.key === view.key;
              return (
                <Link
                  key={v.key}
                  href={viewHref(v.key)}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap border-b-2 px-4 py-4 text-sm font-medium ${FOCUS} ${
                    active
                      ? "border-[#C89B3C] text-[#0F4C5C]"
                      : "border-transparent text-gray-500 hover:text-[#0F4C5C]"
                  }`}
                >
                  {v.label}
                  <span className="ml-2 tabular-nums text-gray-500">
                    {counts[v.key]}
                  </span>
                </Link>
              );
            })}
          </nav>

          <form
            role="search"
            action="/admin/leads"
            className="flex gap-2 border-b border-gray-200 p-4"
          >
            {view.key !== "all" && (
              <input type="hidden" name="view" value={view.key} />
            )}
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search name, email or phone"
              aria-label="Search leads"
              className={`min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-base md:max-w-sm md:text-sm ${FOCUS}`}
            />
            <button
              type="submit"
              className={`rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-[#0F4C5C] hover:bg-gray-50 ${FOCUS}`}
            >
              Search
            </button>
          </form>

          {leads.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-semibold text-gray-900">
                {allLeads.length === 0 ? "No leads yet" : "No matching leads"}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {allLeads.length === 0
                  ? "Add your first lead to start tracking it here."
                  : "Try a different search or filter."}
              </p>
              <Link
                href={
                  allLeads.length === 0 ? "/admin/leads/new" : "/admin/leads"
                }
                className={`mt-4 inline-block text-sm font-semibold text-[#0F4C5C] underline ${FOCUS}`}
              >
                {allLeads.length === 0
                  ? "Add lead"
                  : "Clear search and filters"}
              </Link>
            </div>
          ) : (
            <>
              {/* Mobile: list */}
              <ul className="divide-y divide-gray-200 md:hidden">
                {leads.map((lead) => (
                  <li key={lead.id}>
                    <Link
                      href={leadHref(lead.id)}
                      aria-label={`View lead ${lead.name}`}
                      className={`block p-4 active:bg-gray-50 ${FOCUS}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900">
                            {lead.name}
                          </p>
                          <p className="truncate text-sm text-gray-500">
                            {lead.email}
                          </p>
                          <p className="text-sm text-gray-500">{lead.phone}</p>
                        </div>
                        <StatusBadge status={lead.status} />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <ScoreBadge lead={lead} />
                        <span className="text-sm text-gray-500">
                          {sourceLabel(lead.source)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-gray-500">
                        Assigned to:{" "}
                        {lead.assignedAgent?.name || "Unassigned"}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Desktop: table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[800px] text-left">
                  <thead className="bg-gray-50 text-sm text-gray-600">
                    <tr>
                      {[
                        "Lead",
                        "Assigned agent",
                        "Source",
                        "AI score",
                        "Status",
                      ].map((heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="px-4 py-3 font-medium"
                        >
                          {heading}
                        </th>
                      ))}
                      <th scope="col" className="px-4 py-3">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-900">
                            {lead.name}
                          </p>
                          <p className="text-sm text-gray-500">{lead.email}</p>
                          <p className="text-sm text-gray-500">{lead.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Agent agent={lead.assignedAgent} />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {sourceLabel(lead.source)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <ScoreBadge lead={lead} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={lead.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={leadHref(lead.id)}
                            aria-label={`View ${lead.name}`}
                            className={`inline-block rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-[#0F4C5C] hover:border-[#0F4C5C] ${FOCUS}`}
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Container>
    </main>
  );
}