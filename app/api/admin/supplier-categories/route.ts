import { NextResponse } from "next/server";
import { withHandlers } from "@/lib/handlers";
import {
  getAllSupplierCategoriesService,
  syncSupplierCategoriesService,
} from "@/services/supplier-category/supplierCategory.service";
import { validateSession } from "@/lib/lucia";

export const GET = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  async () => {
    const { user } = await validateSession();

    const categories = await getAllSupplierCategoriesService(
      user.organizationId!
    );

    return NextResponse.json(
      {
        categories: categories.map((cat) => ({
          label: cat.label,
          value: cat.label,
        })),
      },
      { status: 200 }
    );
  }
);

export const POST = withHandlers(
  ["errorHandling", "checkAuth", "checkOrganization"],
  async (request: Request) => {
    const { user } = await validateSession();

    if (user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const { categories } = await request.json();

    if (!Array.isArray(categories)) {
      return NextResponse.json(
        { error: "Format de données invalide" },
        { status: 400 }
      );
    }

    const updatedCategories = await syncSupplierCategoriesService(
      user.organizationId!,
      categories
    );

    return NextResponse.json(
      { success: true, categories: updatedCategories },
      { status: 200 }
    );
  }
);
