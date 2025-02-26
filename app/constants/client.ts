export const errors = {
  CLIENT_ALREADY_EXISTS: {
    code: "CLIENT_ALREADY_EXISTS",
    message: "Un client avec ces informations existe déjà",
  },
  ADJOINT_CLIENT_ALREADY_EXISTS: {
    code: "ADJOINT_CLIENT_ALREADY_EXISTS",
    message: "Un client adjoint avec ces informations existe déjà",
  },
  INVALID_DATA: {
    code: "INVALID_DATA",
    message: "Les données fournies sont invalides",
  },
  SERVER_ERROR: {
    code: "SERVER_ERROR",
    message: "Une erreur est survenue sur le serveur",
  },
  CLIENT_NOT_FOUND: {
    code: "CLIENT_NOT_FOUND",
    message: "Le client n'existe pas",
  },
  NETWORK_ERROR: {
    code: "NETWORK_ERROR",
    message: "Erreur de connexion au serveur",
  },
  UNAUTHORIZED: {
    code: "UNAUTHORIZED",
    message: "Vous n'êtes pas autorisé à effectuer cette action",
  },
};

export type ErrorCode = keyof typeof errors;

export const TO_DELETE = "TO_DELETE";
