import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { logger } from "@/utils/logger";

export async function getUserFeatures() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return { error: "Non authentifié", features: [] };
    }

    const userWithFeatures = await db.user.findUnique({
      where: { id: user.id },
      include: {
        userFeatures: {
          include: {
            appFeature: true,
          },
        },
      },
    });

    if (!userWithFeatures) {
      return { error: "Utilisateur non trouvé", features: [] };
    }

    const features = userWithFeatures.userFeatures.map(
      (uf) => uf.appFeature.key
    );

    return { features, error: null };
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des features",
      context: error,
    }).error();
    return { error: "Erreur serveur", features: [] };
  }
}

export async function hasFeature(featureKey: string) {
  const { features, error } = await getUserFeatures();

  if (error) {
    return false;
  }

  return features.includes(featureKey);
}

export async function checkAccess(requiredFeatures: string[] = []) {
  const { features, error } = await getUserFeatures();

  if (error) {
    return false;
  }

  // Si aucune feature n'est requise, l'accès est autorisé
  if (requiredFeatures.length === 0) {
    return true;
  }

  // Vérifie si l'utilisateur possède au moins une des features requises
  return requiredFeatures.some((feature) => features.includes(feature));
}
