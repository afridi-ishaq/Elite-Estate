
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { getAdminSession } from "@/lib/admin-guard";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;

const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function POST(request) {
  try {
    // Only authenticated administrators can upload.
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("Supabase storage environment variables are missing.");

      return NextResponse.json(
        { success: false, message: "Storage is not configured" },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const files = formData.getAll("files");

    if (files.length === 0 || files.length > MAX_FILES) {
      return NextResponse.json(
        {
          success: false,
          message: `Select between 1 and ${MAX_FILES} images.`,
        },
        { status: 400 }
      );
    }

    // Validate every file before uploading anything.
    for (const file of files) {
      if (
        typeof file === "string" ||
        !file ||
        typeof file.size !== "number"
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid file received." },
          { status: 400 }
        );
      }

      if (!ALLOWED_TYPES[file.type]) {
        return NextResponse.json(
          {
            success: false,
            message: "Only JPEG, PNG, WebP and AVIF images are allowed.",
          },
          { status: 400 }
        );
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          {
            success: false,
            message: "Each image must be between 1 byte and 5 MB.",
          },
          { status: 400 }
        );
      }
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const uploaded = [];

    try {
      for (const file of files) {
        const extension = ALLOWED_TYPES[file.type];
        const filePath = `properties/${randomUUID()}.${extension}`;

        const { error } = await supabase.storage
          .from("property-images")
          .upload(filePath, file, {
            contentType: file.type,
            cacheControl: "31536000",
            upsert: false,
          });

        if (error) {
          throw error;
        }

        const { data } = supabase.storage
          .from("property-images")
          .getPublicUrl(filePath);

        uploaded.push({
          path: filePath,
          url: data.publicUrl,
        });
      }
    } catch (uploadError) {
      // Clean up files if the batch upload fails.
      if (uploaded.length > 0) {
        await supabase.storage
          .from("property-images")
          .remove(uploaded.map((file) => file.path));
      }

      throw uploadError;
    }

    return NextResponse.json({
      success: true,
      images: uploaded,
    });
  } catch (error) {
    console.error("Property image upload failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to upload images. Please try again.",
      },
      { status: 500 }
    );
  }
}
