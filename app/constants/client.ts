export const nationalities = [
  { value: "", label: "Sélectionner une nationalité", flag: "" },
  { value: "FR", label: "Française", flag: "🇫🇷" },
  { value: "DE", label: "Allemande", flag: "🇩🇪" },
  { value: "IT", label: "Italienne", flag: "🇮🇹" },
  { value: "ES", label: "Espagnole", flag: "🇪🇸" },
  { value: "PT", label: "Portugaise", flag: "🇵🇹" },
  { value: "GB", label: "Britannique", flag: "🇬🇧" },
  { value: "IE", label: "Irlandaise", flag: "🇮🇪" },
  { value: "BE", label: "Belge", flag: "🇧🇪" },
  { value: "NL", label: "Néerlandaise", flag: "🇳🇱" },
  { value: "LU", label: "Luxembourgeoise", flag: "🇱🇺" },
  { value: "CH", label: "Suisse", flag: "🇨🇭" },
  { value: "AT", label: "Autrichienne", flag: "🇦🇹" },
  { value: "GR", label: "Grecque", flag: "🇬🇷" },
  { value: "DK", label: "Danoise", flag: "🇩🇰" },
  { value: "SE", label: "Suédoise", flag: "🇸🇪" },
  { value: "NO", label: "Norvégienne", flag: "🇳🇴" },
  { value: "FI", label: "Finlandaise", flag: "🇫🇮" },
  { value: "PL", label: "Polonaise", flag: "🇵🇱" },
  { value: "CZ", label: "Tchèque", flag: "🇨🇿" },
  { value: "SK", label: "Slovaque", flag: "🇸🇰" },
  { value: "HU", label: "Hongroise", flag: "🇭🇺" },
  { value: "RO", label: "Roumaine", flag: "🇷🇴" },
  { value: "BG", label: "Bulgare", flag: "🇧🇬" },
  { value: "HR", label: "Croate", flag: "🇭🇷" },
  { value: "SI", label: "Slovène", flag: "🇸🇮" },
  { value: "EE", label: "Estonienne", flag: "🇪🇪" },
  { value: "LV", label: "Lettone", flag: "🇱🇻" },
  { value: "LT", label: "Lituanienne", flag: "🇱🇹" },
  { value: "MT", label: "Maltaise", flag: "🇲🇹" },
  { value: "CY", label: "Chypriote", flag: "🇨🇾" },
  { value: "IS", label: "Islandaise", flag: "🇮🇸" },
  { value: "IL", label: "Israélienne", flag: "🇮🇱" },
  { value: "US", label: "Américaine", flag: "🇺🇸" },
];

export const errors = {
  CLIENT_ALREADY_EXISTS: {
    code: "CLIENT_ALREADY_EXISTS",
    message: "Un client avec ces informations existe déjà",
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
