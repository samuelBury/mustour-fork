import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { getUserFeatures } from "@/actions/user-features";

export async function GET() {
  try {
    const { user } = await validateSession();

    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { features, error } = await getUserFeatures();

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ features });
  } catch (error) {
    console.error("Erreur lors de la récupération des features:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des features" },
      { status: 500 }
    );
  }
}
