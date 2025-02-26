import { NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";
import { uploadPhoto } from "@/lib/storageUtilities/photo";

// Fonction pour extraire les données du formulaire
const formDataToObject = async (request: Request) => {
  const formData = await request.formData();
  const data: Record<string, any> = {};

  formData.forEach((value, key) => {
    if (key !== "photo") {
      data[key] = value;
    }
  });

  // Récupérer la photo séparément
  const photo = formData.get("photo") as File | null;

  return { data, photo };
};

export async function POST(request: Request) {
  try {
    const { user } = await validateSession();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!user.organizationId) {
      return NextResponse.json(
        { error: "User not associated with any organization" },
        { status: 400 }
      );
    }

    // Extraire les données du formulaire
    const { data, photo } = await formDataToObject(request);

    // Vérifier si un hébergement avec le même nom et la même adresse existe déjà
    const existingHosting = await db.hosting.findFirst({
      where: {
        title: data.title,
        address: data.address,
        city: data.city,
        country: data.country,
        organizationId: user.organizationId,
      },
    });

    if (existingHosting) {
      return NextResponse.json(
        { error: "Un hébergement avec ce nom et cette adresse existe déjà" },
        { status: 409 }
      );
    }

    // Créer le nouvel hébergement
    const hosting = await db.hosting.create({
      data: {
        title: data.title,
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
        region: data.region || "",
        country: data.country,
        phone1: data.phone1,
        phone2: data.phone2,
        fax: data.fax,
        website: data.website,
        category: data.category,
        rating: parseFloat(data.rating) || 0,
        company: data.company,
        contact: data.contact,
        responsible: data.responsible,
        exchangeRate: data.exchangeRate,
        typeOfPlace: data.typeOfPlace,
        organization: {
          connect: { id: user.organizationId },
        },
      },
    });

    // Uploader la photo si présente
    let photoUrl = null;
    if (photo) {
      try {
        const url = await uploadPhoto({
          photoFile: photo,
          entityId: hosting.id,
          entityType: "hosting",
          createdBy: user.id,
        });
        await db.hosting.update({
          where: { id: hosting.id },
          data: { photo: url },
        });
      } catch (error) {
        logger({
          message: "Error uploading photo",
          context: error,
        }).error();
      }
    }

    return NextResponse.json(hosting);
  } catch (error) {
    logger({
      message: "Error creating hosting",
      context: error,
    }).error();

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
