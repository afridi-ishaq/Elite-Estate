"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import DeletePropertyButton from "@/components/DeletePropertyButton";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89B3C]";

export default function PropertySearchList({ properties, deletePropertyAction }) {
  const [query, setQuery] = useState("");

  const filteredProperties = useMemo(() => {
    const needle = query.trim().toLowerCase();

    if (!needle) return properties;

    return properties.filter((property) =>
      [property.title, property.city, property.propertyType].some(
        (value) => value?.toLowerCase().includes(needle)
      )
    );
  }, [properties, query]);

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 p-4">
        <div className="relative max-w-sm">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, city or type..."
            aria-label="Search properties"
            className={`w-full rounded-lg border border-gray-300 px-4 py-2.5 pr-10 text-sm ${FOCUS}`}
          />

          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {filteredProperties.length === 0 ? (
        <div className="p-10 text-center">
          <p className="font-semibold text-gray-900">
            {properties.length === 0
              ? "No properties yet"
              : "No matching properties"}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            {properties.length === 0
              ? "Add your first listing to see it here."
              : "Try a different title, city or type."}
          </p>

          {properties.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className={`mt-4 text-sm font-semibold text-[#0F4C5C] underline ${FOCUS}`}
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="divide-y divide-gray-200">
            {filteredProperties.map((property) => {
              const imageUrl =
                property.imageUrl ||
                property.image ||
                property.images?.[0];

              return (
                <li
                  key={property.id}
                  className="flex flex-col gap-3 p-4 hover:bg-gray-50 md:flex-row md:items-center md:gap-6"
                >
                  <div className="flex min-w-0 items-center gap-4 md:flex-1">
                    <div className="relative flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-xs text-gray-500">
                      {typeof imageUrl === "string" ? (
                        <Image
                          src={imageUrl}
                          alt=""
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        "No image"
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">
                        {property.title}
                      </p>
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
  action={() => deletePropertyAction(property.id)}
/>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500">
            Showing {filteredProperties.length} of {properties.length}{" "}
            {properties.length === 1 ? "property" : "properties"}
          </p>
        </>
      )}
    </div>
  );
}
