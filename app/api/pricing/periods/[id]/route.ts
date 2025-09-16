import { NextRequest, NextResponse } from "next/server";
import { pricingService } from "@/services/hosting/pricing.service";
import { pricingPeriodSchema } from "@/types/hostingPricingPeriod";
import { pricingMutations } from "@/repository/pricing/mutations";
import { withHandlers } from "@/lib/handlers";

/**
 * Route pour récupérer une période tarifaire spécifique
 */
export const GET = withHandlers(
  ["checkAuth", "errorHandling"],
  async (
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const pricingPeriod = await pricingService.getPricingPeriodById(id);

    if (!pricingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    return NextResponse.json(pricingPeriod);
  }
);

/**
 * Route pour mettre à jour une période tarifaire
 */
export const PUT = withHandlers(
  ["checkAuth", "errorHandling"],
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const url = new URL(req.url);
    const forceOverlap = url.searchParams.get("forceOverlap") === "true";

    // Vérifier que la période existe
    const existingPeriod = await pricingService.getPricingPeriodById(id);
    if (!existingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    // Vérifier le Content-Type pour déterminer si c'est FormData ou JSON
    const contentType = req.headers.get("content-type") || "";

    let documents: any[] | undefined;
    let documentsToDelete: string[] | undefined;
    let periodData: any;
    let isDocumentsOnlyUpdate = false;

    if (contentType.includes("multipart/form-data")) {
      // C'est un FormData (pour l'upload de documents avec fichiers réels)
      const formData = await req.formData();
      isDocumentsOnlyUpdate = true;

      // Récupérer les fichiers
      const files = formData.getAll("files") as File[];

      // Récupérer les métadonnées
      const periodDataStr = formData.get("periodData") as string;
      const newDocsMetadata = formData.get("newDocuments") as string;
      const existingDocsStr = formData.get("existingDocuments") as string;
      const docsToDeleteStr = formData.get("documentsToDelete") as string;

      // Parser les données
      periodData = periodDataStr ? JSON.parse(periodDataStr) : {};
      const newDocuments = newDocsMetadata ? JSON.parse(newDocsMetadata) : [];
      const existingDocuments = existingDocsStr
        ? JSON.parse(existingDocsStr)
        : [];
      documentsToDelete = docsToDeleteStr ? JSON.parse(docsToDeleteStr) : [];

      // Associer les fichiers aux métadonnées
      documents = [
        ...newDocuments.map((meta: any, index: number) => ({
          ...meta,
          file: files[index], // Associer le vrai fichier File
        })),
        ...existingDocuments,
      ];
    } else {
      // C'est du JSON (comportement normal)
      const data = await req.json();
      periodData = data;
      documents = data.documents;
      documentsToDelete = data.documentsToDelete;
    }

    // Validation du schema de base (sans documents)
    const {
      documents: _docs,
      documentsToDelete: _docsDel,
      ...baseData
    } = periodData;
    const validatedData = pricingPeriodSchema.parse(baseData);

    try {
      // Si on fait juste un update de documents, forcer l'overlap pour éviter la validation
      const shouldForceOverlap = isDocumentsOnlyUpdate || forceOverlap;
      // Mise à jour avec gestion des chevauchements et documents
      const updatedPeriod = await pricingService.updatePricingPeriod(
        id,
        { ...validatedData, documents, documentsToDelete },
        shouldForceOverlap
      );
      return NextResponse.json(updatedPeriod);
    } catch (error) {
      // Gestion des erreurs spécifiques
      if (error instanceof Error) {
        // Vérifier si c'est une erreur JSON (chevauchement nécessitant confirmation)
        try {
          const errorData = JSON.parse(error.message);
          if (errorData.type === "OVERLAP_CONFIRMATION_NEEDED") {
            return NextResponse.json(
              { message: error.message },
              { status: 409 }
            );
          }
        } catch (parseError) {
          // Si ce n'est pas un JSON, traiter comme une erreur normale
        }

        // Erreur standard de chevauchement ou autre
        if (error.message.includes("chevauche")) {
          return NextResponse.json({ message: error.message }, { status: 409 });
        }
      }
      throw error;
    }
  }
);

/**
 * Route pour supprimer une période tarifaire
 */
export const DELETE = withHandlers(
  ["checkAuth", "errorHandling"],
  async (
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;

    // Vérifier que la période existe
    const existingPeriod = await pricingService.getPricingPeriodById(id);
    if (!existingPeriod) {
      return NextResponse.json(
        { message: "Période tarifaire non trouvée" },
        { status: 404 }
      );
    }

    await pricingMutations.deletePricingPeriod(id);

    return NextResponse.json({
      message: "Période tarifaire supprimée avec succès",
    });
  }
);
