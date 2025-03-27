"use server";

import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/lucia";
import { Role } from "@/types/auth";
import { FEATURES } from "@/app/constants/data";
import { handlePrismaError } from "@/lib/handlers/prismaErrorHandler";

const prisma = new PrismaClient();

// Schéma de validation pour la création d'un utilisateur
const createUserSchema = z.object({
  email: z.string().email("Email invalide"),
  name: z.string().min(1, "Le nom est requis"),
  role: z.nativeEnum(Role),
  organizationId: z.string(),
});

// Schéma de validation pour la mise à jour d'un utilisateur
const updateUserSchema = z.object({
  id: z.string(),
  email: z.string().email("Email invalide").optional(),
  name: z.string().min(1, "Le nom est requis").optional(),
  role: z.nativeEnum(Role).optional(),
  organizationId: z.string(),
});

// Schéma pour la gestion des features
const updateFeaturesSchema = z.object({
  userId: z.string(),
  features: z.array(z.string()),
});

// Schéma pour la création d'une organisation
const createOrganizationSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
});

// Créer une organisation (accessible uniquement aux utilisateurs de l'org 1)
export async function createOrganization(
  data: z.infer<typeof createOrganizationSchema>
) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    // Vérifier si l'utilisateur est administrateur de l'organisation 1
    if (currentUser.organizationId !== "1" || currentUser.role !== Role.ADMIN) {
      return {
        error:
          "Seuls les administrateurs de l'organisation principale peuvent créer des organisations",
      };
    }

    // Validation des données
    const validatedData = createOrganizationSchema.safeParse(data);
    if (!validatedData.success) {
      return { error: validatedData.error.message };
    }

    // Vérifier si une organisation avec ce nom existe déjà
    const existingOrg = await prisma.organization.findFirst({
      where: { name: data.name },
    });

    if (existingOrg) {
      return { error: "Une organisation avec ce nom existe déjà" };
    }

    // Créer l'organisation
    const organization = await prisma.organization.create({
      data: {
        ...validatedData.data,
        name: validatedData.data.name,
      },
    });

    return { success: true, organization };
  } catch (error) {
    console.error("Erreur lors de la création de l'organisation:", error);
    return {
      error: "Une erreur est survenue lors de la création de l'organisation",
    };
  }
}

// Récupérer tous les utilisateurs
export async function getUsers() {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    const users = await prisma.user.findMany({
      where: {
        // Si l'utilisateur n'est pas admin d'org 1, filtre par son organizationId
        ...(currentUser.organizationId !== "1" && {
          organizationId: currentUser.organizationId,
        }),
      },
      include: {
        organization: true,
        userFeatures: {
          include: {
            appFeature: true,
          },
        },
      },
    });

    return { users, canSetOrganization: currentUser.organizationId === "1" };
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs:", error);
    return {
      error: "Une erreur est survenue lors de la récupération des utilisateurs",
    };
  }
}

// Récupérer toutes les organisations
export async function getOrganizations() {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    // Si l'utilisateur est de l'org 1, retourne toutes les organisations
    // Sinon, uniquement son organisation
    const organizations = await prisma.organization.findMany({
      where: {
        ...(currentUser.organizationId !== "1" && {
          id: currentUser.organizationId,
        }),
      },
    });

    return { organizations };
  } catch (error) {
    console.error("Erreur lors de la récupération des organisations:", error);
    return {
      error:
        "Une erreur est survenue lors de la récupération des organisations",
    };
  }
}

// Créer un utilisateur
export async function createUser(data: z.infer<typeof createUserSchema>) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    // Valider les données d'entrée
    const validatedData = createUserSchema.safeParse(data);
    if (!validatedData.success) {
      return { error: validatedData.error.message };
    }

    // Si l'utilisateur n'est pas de l'org 1, force l'organizationId à son propre organizationId
    const organizationId =
      currentUser.organizationId === "1"
        ? data.organizationId
        : currentUser.organizationId;

    const { email, name, role } = validatedData.data;

    // Création de l'utilisateur
    const user = await prisma.user.create({
      data: {
        email,
        name,
        role,
        organization: {
          connect: {
            id: organizationId,
          },
        },
      },
    });

    return { user };
  } catch (error) {
    const errorHandler = handlePrismaError(error);
    console.log("error handler", JSON.stringify(errorHandler));
    return {
      error:
        errorHandler?.error ||
        "Une erreur est survenue lors de la création de l'utilisateur",
    };
  }
}

// Mettre à jour un utilisateur
export async function updateUser(data: z.infer<typeof updateUserSchema>) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    // Valider les données d'entrée
    const validatedData = updateUserSchema.safeParse(data);
    if (!validatedData.success) {
      return { error: validatedData.error.message };
    }

    // Vérifier que l'utilisateur existe et appartient à l'organisation de l'utilisateur courant
    const user = await prisma.user.findUnique({
      where: { id: data.id },
    });

    if (!user) {
      return { error: "Utilisateur non trouvé" };
    }

    if (
      currentUser.organizationId !== "1" &&
      user.organizationId !== currentUser.organizationId
    ) {
      return { error: "Non autorisé à modifier cet utilisateur" };
    }

    // Si l'utilisateur n'est pas de l'org 1, on ne peut pas changer l'organizationId
    const updateData =
      currentUser.organizationId === "1"
        ? validatedData.data
        : { ...validatedData.data, organizationId: undefined };

    // Mise à jour de l'utilisateur
    const updatedUser = await prisma.user.update({
      where: { id: data.id },
      data: updateData,
    });

    return { user: updatedUser };
  } catch (error) {
    console.error("Erreur lors de la mise à jour de l'utilisateur:", error);
    return {
      error: "Une erreur est survenue lors de la mise à jour de l'utilisateur",
    };
  }
}

// Supprimer un utilisateur
export async function deleteUser(userId: string) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    // Vérifier que l'utilisateur existe et appartient à l'organisation de l'utilisateur courant
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return { error: "Utilisateur non trouvé" };
    }

    if (
      currentUser.organizationId !== "1" &&
      user.organizationId !== currentUser.organizationId
    ) {
      return { error: "Non autorisé à supprimer cet utilisateur" };
    }

    // Ne pas permettre de supprimer son propre compte
    if (userId === currentUser.id) {
      return { error: "Vous ne pouvez pas supprimer votre propre compte" };
    }

    // Suppression de l'utilisateur
    await prisma.user.delete({
      where: { id: userId },
    });

    return { success: true };
  } catch (error) {
    console.error("Erreur lors de la suppression de l'utilisateur:", error);
    return {
      error: "Une erreur est survenue lors de la suppression de l'utilisateur",
    };
  }
}

// Récupérer toutes les features disponibles
export async function getFeatures() {
  try {
    const features = await prisma.appFeature.findMany();
    return { features };
  } catch (error) {
    console.error("Erreur lors de la récupération des features:", error);
    return {
      error: "Une erreur est survenue lors de la récupération des features",
    };
  }
}

// Récupérer les features d'un utilisateur
export async function getUserFeatures(userId: string) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    // Vérifier que l'utilisateur existe et appartient à l'organisation de l'utilisateur courant
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return { error: "Utilisateur non trouvé" };
    }

    if (
      currentUser.organizationId !== "1" &&
      user.organizationId !== currentUser.organizationId
    ) {
      return { error: "Non autorisé à consulter cet utilisateur" };
    }

    const userFeatures = await prisma.userFeature.findMany({
      where: { userId },
      include: { appFeature: true },
    });

    return {
      features: userFeatures.map((uf) => uf.appFeature.key),
    };
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des features de l'utilisateur:",
      error
    );
    return {
      error:
        "Une erreur est survenue lors de la récupération des features de l'utilisateur",
    };
  }
}

// Mettre à jour les features d'un utilisateur
export async function updateUserFeatures(
  data: z.infer<typeof updateFeaturesSchema>
) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return { error: "Non autorisé" };
    }

    // Valider les données d'entrée
    const validatedData = updateFeaturesSchema.safeParse(data);
    if (!validatedData.success) {
      return { error: validatedData.error.message };
    }

    // Vérifier que l'utilisateur existe et appartient à l'organisation de l'utilisateur courant
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
    });

    if (!user) {
      return { error: "Utilisateur non trouvé" };
    }

    if (
      currentUser.organizationId !== "1" &&
      user.organizationId !== currentUser.organizationId
    ) {
      return { error: "Non autorisé à modifier cet utilisateur" };
    }

    // Récupérer tous les features disponibles
    const allFeatures = await prisma.appFeature.findMany();
    const featuresMap = new Map(allFeatures.map((f) => [f.key, f.id]));

    // Supprimer toutes les features existantes
    await prisma.userFeature.deleteMany({
      where: { userId: data.userId },
    });

    // Ajouter les nouvelles features
    const featuresToAdd = data.features
      .filter((f) => featuresMap.has(f))
      .map((f) => ({
        userId: data.userId,
        featureId: featuresMap.get(f)!,
      }));

    if (featuresToAdd.length > 0) {
      await prisma.userFeature.createMany({
        data: featuresToAdd,
      });
    }

    return { success: true };
  } catch (error) {
    console.error(
      "Erreur lors de la mise à jour des features de l'utilisateur:",
      error
    );
    return {
      error:
        "Une erreur est survenue lors de la mise à jour des features de l'utilisateur",
    };
  }
}

// Script d'initialisation des features dans la base de données
export async function initializeFeatures() {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser || currentUser.role !== "ADMIN") {
      return { error: "Non autorisé" };
    }

    // Liste des features à créer
    const featuresToCreate = [
      {
        key: FEATURES.CREATE_HOSTING,
        name: "Création d'un hébergement",
        description: "Permet de créer un nouvel hébergement",
      },
      {
        key: FEATURES.CREATE_CLIENT,
        name: "Création d'une fiche client",
        description: "Permet de créer une nouvelle fiche client",
      },
      {
        key: FEATURES.CREATE_FLIGHT,
        name: "Création d'un vol",
        description: "Permet de créer un nouveau vol",
      },
    ];

    // Créer les features qui n'existent pas encore
    for (const feature of featuresToCreate) {
      await prisma.appFeature.upsert({
        where: { key: feature.key },
        update: { name: feature.name, description: feature.description },
        create: feature,
      });
    }

    return { success: true };
  } catch (error) {
    console.error("Erreur lors de l'initialisation des features:", error);
    return {
      error: "Une erreur est survenue lors de l'initialisation des features",
    };
  }
}
