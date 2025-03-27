// prismaErrorHandler.ts
import { Prisma } from "@prisma/client";
import { logger } from "@/utils/logger";

// Objet de mapping : chaque code correspond à un status et un message court pour l'utilisateur
export const prismaErrorMap: Record<
  string,
  { status: number; message: string }
> = {
  P2000: { status: 400, message: "La valeur saisie est trop longue." },
  P2001: { status: 404, message: "Enregistrement non trouvé." },
  P2002: { status: 409, message: "Une donnée identique existe déjà." },
  P2003: { status: 400, message: "Erreur de clé étrangère." },
  P2004: { status: 400, message: "Erreur de contrainte en base." },
  P2005: { status: 400, message: "Valeur invalide pour ce champ." },
  P2006: { status: 400, message: "Valeur non valide." },
  P2007: { status: 400, message: "Erreur de validation des données." },
  P2008: { status: 400, message: "Erreur d'analyse de la requête." },
  P2009: { status: 400, message: "Erreur de validation de la requête." },
  P2010: { status: 400, message: "La requête a échoué." },
  P2011: { status: 400, message: "Violation de contrainte non nul." },
  P2012: { status: 400, message: "Valeur requise manquante." },
  P2013: { status: 400, message: "Argument requis manquant." },
  P2014: { status: 400, message: "Relation requise violée." },
  P2015: { status: 404, message: "Enregistrement lié non trouvé." },
  P2016: { status: 400, message: "Erreur d'interprétation de la requête." },
  P2017: {
    status: 400,
    message: "Les enregistrements liés ne sont pas connectés.",
  },
  P2018: { status: 404, message: "Enregistrements liés non trouvés." },
  P2019: { status: 400, message: "Erreur de saisie." },
  P2020: { status: 400, message: "Valeur hors limite." },
  P2021: { status: 400, message: "Table inexistante." },
  P2022: { status: 400, message: "Colonne inexistante." },
  P2023: { status: 400, message: "Données incohérentes." },
  P2024: { status: 500, message: "Délai de connexion dépassé." },
  P2025: { status: 404, message: "Enregistrement requis non trouvé." },
  P2026: { status: 400, message: "Fonctionnalité non supportée." },
  P2027: { status: 400, message: "Plusieurs erreurs survenues." },
  P2028: { status: 500, message: "Erreur de transaction." },
  P2029: { status: 400, message: "Limite de paramètres dépassée." },
  P2030: { status: 400, message: "Index de recherche introuvable." },
  P2031: { status: 500, message: "Configuration MongoDB incorrecte." },
  P2033: { status: 400, message: "Nombre trop grand pour ce champ." },
  P2034: { status: 500, message: "Conflit de transaction, réessayez." },
  P2035: { status: 500, message: "Erreur interne de la base." },
  P2036: { status: 500, message: "Erreur du connecteur externe." },
  P2037: { status: 500, message: "Trop de connexions à la base." },
};

export function handlePrismaError(error: unknown) {
  // PrismaClientKnownRequestError (ex: violation d’unicité, relation manquante, etc.)
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const errorData = prismaErrorMap[error.code];
    if (errorData) {
      return {
        error: errorData.message,
        status: errorData.status,
        code: error.code,
      };
    }

    return {
      error: `Erreur connue Prisma (${error.code})`,
      status: 400,
      code: error.code,
    };
  }

  // PrismaClientValidationError (ex: mauvaise forme des données envoyées)
  if (error instanceof Prisma.PrismaClientValidationError) {
    logger({
      message: "Erreur de validation Prisma",
      context: error,
    }).warn();

    return {
      error: "Données invalides envoyées à la base de données.",
      status: 400,
    };
  }

  // PrismaClientInitializationError ou PrismaClientRustPanicError
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    logger({
      message: "Erreur critique du client Prisma",
      context: error,
    }).error();

    return {
      error: "Erreur critique du serveur de base de données.",
      status: 500,
    };
  }

  // PrismaClientUnknownRequestError (ex: erreurs non mappées mais identifiées)
  if (error instanceof Prisma.PrismaClientUnknownRequestError) {
    logger({
      message: "Erreur inconnue Prisma",
      context: error,
    }).error();

    return {
      error: "Une erreur inconnue est survenue avec la base de données.",
      status: 500,
    };
  }

  // Si ce n’est pas une erreur Prisma connue
  logger({
    message: "Erreur non gérée",
    context: error,
  }).error();

  return {
    error: "Erreur interne du serveur.",
    status: 500,
  };
}
