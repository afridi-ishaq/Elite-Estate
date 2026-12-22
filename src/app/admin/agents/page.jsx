export const dynamic = "force-dynamic";

import Link from "next/link";
import Container from "@/components/Container";
import { getAgents } from "@/lib/agent-service";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89B3C]";

function Avatar({ agent }) {
  if (agent.image) {
    return (
      <img
        src={agent.image}
        alt=""
        className="h-12 w-12 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#D9C7A7]/40 font-semibold text-[#0F4C5C]"
    >
      {agent.name?.charAt(0).toUpperCase() || "?"}
    </div>
  );
}

export default async function AdminAgentsPage({ searchParams }) {
  const params = (await searchParams) || {};
  const query = typeof params.q === "string" ? params.q.trim() : "";

  const allAgents = await getAgents();
  const needle = query.toLowerCase();
  const agents = needle
    ? allAgents.filter((a) =>
        [a.name, a.title, a.email, a.phone].some((value) =>
          value?.toLowerCase().includes(needle)
        )
      )
    : allAgents;

  return (
    <main className="min-h-screen pb-24 pt-24 md:pt-32">
      <Container>
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#0F4C5C]">Agents</h1>
            <p className="mt-1 text-gray-600">
              Manage your team and their profiles.
            </p>
          </div>
          <Link
            href="/admin/agents/new"
            className={`inline-flex items-center justify-center rounded-lg bg-[#0F4C5C] px-5 py-3 font-semibold text-white hover:bg-[#0b3a46] ${FOCUS}`}
          >
            Add agent
          </Link>
        </header>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <form action="/admin/agents" className="flex gap-2 border-b border-gray-200 p-4">
            <input
              key={query}
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search name, title, email or phone"
              aria-label="Search agents"
              className={`min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-base md:max-w-sm md:text-sm ${FOCUS}`}
            />
            <button
              type="submit"
              className={`rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-[#0F4C5C] hover:bg-gray-50 ${FOCUS}`}
            >
              Search
            </button>
          </form>

          {agents.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-semibold text-gray-900">
                {allAgents.length === 0 ? "No agents yet" : "No matching agents"}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {allAgents.length === 0
                  ? "Add your first agent to start building your team."
                  : "Try a different name, email or phone number."}
              </p>
              <Link
                href={allAgents.length === 0 ? "/admin/agents/new" : "/admin/agents"}
                className={`mt-4 inline-block text-sm font-semibold text-[#0F4C5C] underline ${FOCUS}`}
              >
                {allAgents.length === 0 ? "Add agent" : "Clear search"}
              </Link>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-gray-200">
                {agents.map((agent) => (
                  <li
                    key={agent.id}
                    className="flex flex-col gap-3 p-4 hover:bg-gray-50 md:flex-row md:items-center md:gap-6"
                  >
                    <div className="flex min-w-0 items-center gap-3 md:flex-1">
                      <Avatar agent={agent} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-900">{agent.name}</p>
                        <p className="truncate text-sm text-gray-500">
                          {agent.title || "Property agent"}
                        </p>
                      </div>
                    </div>

                    <div className="min-w-0 text-sm text-gray-600 md:flex-1">
                      <p className="truncate">{agent.email}</p>
                      {agent.phone && <p>{agent.phone}</p>}
                    </div>

                    <Link
                      href={`/admin/agents/${agent.id}`}
                      aria-label={`Edit ${agent.name}`}
                      className={`rounded-lg border border-gray-300 px-4 py-2 text-center text-sm font-medium text-[#0F4C5C] hover:border-[#0F4C5C] ${FOCUS}`}
                    >
                      Edit
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500">
                Showing {agents.length} of {allAgents.length}{" "}
                {allAgents.length === 1 ? "agent" : "agents"}
              </p>
            </>
          )}
        </div>
      </Container>
    </main>
  );
}