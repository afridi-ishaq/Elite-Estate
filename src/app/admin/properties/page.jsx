
export const dynamic = "force-dynamic";
import { deleteProperty } from "@/actions/delete-property";
import Link from "next/link";
import Container from "@/components/Container";
import { getAdminProperties } from "@/lib/admin-property-service";
import PropertySearchList from "@/components/admin/PropertySearchList";



async function deletePropertyAction(id) {
  "use server";
  await deleteProperty(id);
}
export default async function AdminPropertiesPage() {
  const properties = (await getAdminProperties()) || [];

  return (
    <main className="min-h-screen pb-24 pt-24 md:pt-32">
      <Container>
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#0F4C5C]">
              Properties
            </h1>
            <p className="mt-1 text-gray-600">
              Manage your property listings.
            </p>
          </div>

          <Link
            href="/admin/properties/new"
            className="inline-flex items-center justify-center rounded-lg bg-[#0F4C5C] px-5 py-3 font-semibold text-white hover:bg-[#0b3a46] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89B3C]"
          >
            Add property
          </Link>
        </header>

        <PropertySearchList
  properties={properties}
  deletePropertyAction={deletePropertyAction}
/>
      </Container>
    </main>
  );
}
