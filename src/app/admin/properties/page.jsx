export const dynamic = "force-dynamic";

import Link from "next/link";
import Image from "next/image";
import Container from "@/components/Container";
import { getAdminProperties } from "@/lib/admin-property-service";
import DeletePropertyButton from "@/components/DeletePropertyButton";
import { deleteProperty } from "@/actions/delete-property";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89B3C]";

export default async function AdminPropertiesPage({ searchParams }) {
  const params = (await searchParams) || {};
  const query = typeof params.q === "string" ? params.q.trim() : "";

  const allProperties = (await getAdminProperties()) || [];
  const needle = query.toLowerCase();
  const properties = needle
    ? allProperties.filter((p) =>
        [p.title, p.city, p.propertyType].some((value) =>
          value?.toLowerCase().includes(needle)
        )
      )
    : allProperties;

  return (
    <main className="min-h-screen pb-24 pt-24 md:pt-32">
      <Container>
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#0F4C5C]">Properties</h1>
            <p className="mt-1 text-gray-600">Manage your property listings.</p>
          </div>
          <Link
            href="/admin/properties/new"
            className={`inline-flex items-center justify-center rounded-lg bg-[#0F4C5C] px-5 py-3 font-semibold text-white hover:bg-[#0b3a46] ${FOCUS}`}
          >
            Add property
          </Link>
        </header>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <form action="/admin/properties" className="flex gap-2 border-b border-gray-200 p-4">
            <input
              key={query}
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search title, city or type"
              aria-label="Search properties"
              className={`min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-base md:max-w-sm md:text-sm ${FOCUS}`}
            />
            <button
              type="submit"
              className={`rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-[#0F4C5C] hover:bg-gray-50 ${FOCUS}`}
            >
              Search
            </button>
          </form>

          {properties.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-semibold text-gray-900">
                {allProperties.length === 0 ? "No properties yet" : "No matching properties"}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {allProperties.length === 0
                  ? "Add your first listing to see it here."
                  : "Try a different title, city or type."}
              </p>
              <Link
                href={allProperties.length === 0 ? "/admin/properties/new" : "/admin/properties"}
                className={`mt-4 inline-block text-sm font-semibold text-[#0F4C5C] underline ${FOCUS}`}
              >
                {allProperties.length === 0 ? "Add property" : "Clear search"}
              </Link>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-gray-200">
                {properties.map((property) => {
                  const imageUrl =
                    property.imageUrl || property.image || property.images?.[0];

                  return (
                    <li
                      key={property.id}
                      className="flex flex-col gap-3 p-4 hover:bg-gray-50 md:flex-row md:items-center md:gap-6"
                    >
                      <div className="flex min-w-0 items-center gap-4 md:flex-1">
                        <div className="relative flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-xs text-gray-500">
                          {typeof imageUrl === "string" ? (
                            <Image src={imageUrl} alt="" fill sizes="96px" className="object-cover" />
                          ) : (
                            "No image"
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900">{property.title}</p>
                          <p className="truncate text-sm text-gray-500">
                            {property.city || "City not set"}
                          </p>
                          <p className="truncate text-sm text-gray-500">
                            {property.propertyType || "Type not set"}
                          </p>
                        </div>
                      </div>

                      <p className="font-semibold tabular-nums text-gray-900 md:w-48 md:text-right">
                        {property.price
                          ? `PKR ${property.price.toLocaleString()}`
                          : "Price not set"}
                      </p>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/properties/${property.id}`}
                          aria-label={`Edit ${property.title}`}
                          className={`rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-[#0F4C5C] hover:border-[#0F4C5C] ${FOCUS}`}
                        >
                          Edit
                        </Link>
                        <DeletePropertyButton
                          action={async () => {
                            "use server";
                            await deleteProperty(property.id);
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500">
                Showing {properties.length} of {allProperties.length}{" "}
                {allProperties.length === 1 ? "property" : "properties"}
              </p>
            </>
          )}
        </div>
      </Container>
    </main>
  );
}