
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-guard";

export async function PATCH(request, { params }) {
  if (!(await getAdminSession())) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const title = String(body.title || "").trim();
    const city = String(body.city || "").trim();
    const description = String(body.description || "").trim();
    const price = Number(body.price);
    const bedrooms = Number(body.bedrooms);
    const bathrooms = Number(body.bathrooms);

    if (
      !title ||
      !city ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(bedrooms) ||
      bedrooms < 0 ||
      !Number.isInteger(bathrooms) ||
      bathrooms < 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide valid property details.",
        },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(body.images) ||
      body.images.length > 10 ||
      body.images.some(
        (url) => typeof url !== "string" || !url.trim()
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid images. A maximum of 10 images is allowed.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.property.findUnique({
      where: { id },
      select: { agentId: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Property not found." },
        { status: 404 }
      );
    }

    const agentId =
      typeof body.agentId === "string" && body.agentId.trim()
        ? body.agentId.trim()
        : null;

    const property = await prisma.property.update({
      where: { id },
      data: {
        title,
        description,
        city,
        price,
        bedrooms,
        bathrooms,
        images: body.images.map((url) => url.trim()),
        featured: Boolean(body.featured),
        propertyType:
          typeof body.propertyType === "string" &&
          body.propertyType.trim()
            ? body.propertyType.trim()
            : null,
        agentId,
      },
    });

    revalidatePath("/properties");
    revalidatePath(`/properties/${id}`);
    revalidatePath("/admin/properties");
    revalidatePath(`/admin/properties/${id}`);

    if (existing.agentId) {
      revalidatePath(`/agents/${existing.agentId}`);
    }

    if (agentId) {
      revalidatePath(`/agents/${agentId}`);
    }

    return NextResponse.json({
      success: true,
      property,
    });
  } catch (error) {
    console.error("Property update failed:", error);

    if (error.code === "P2025") {
      return NextResponse.json(
        { success: false, message: "Property not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update property.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  if (!(await getAdminSession())) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;

    await prisma.property.delete({ where: { id } });

    revalidatePath("/properties");
    revalidatePath("/admin/properties");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Failed to delete property" },
      { status: 500 }
    );
  }
}
