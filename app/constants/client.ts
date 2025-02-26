import {
  GB,
  FR,
  DE,
  IT,
  ES,
  PT,
  IE,
  BE,
  NL,
  LU,
  CH,
  AT,
  GR,
  DK,
  SE,
  NO,
  FI,
  PL,
  CZ,
  SK,
  HU,
  RO,
  BG,
  HR,
  SI,
  EE,
  LV,
  LT,
  MT,
  CY,
  IS,
  IL,
  US,
} from "country-flag-icons/react/3x2";

export const nationalities = (
  label: string = "Sélectionner une nationalité",
  country: boolean = false
) => [
  { value: "", label: label, Flag: null },
  { value: "FR", label: `${country ? "France" : "Française"}`, Flag: FR },
  { value: "DE", label: `${country ? "Allemagne" : "Allemande"}`, Flag: DE },
  { value: "IT", label: `${country ? "Italie" : "Italienne"}`, Flag: IT },
  { value: "ES", label: `${country ? "Espagne" : "Espagnole"}`, Flag: ES },
  { value: "PT", label: `${country ? "Portugal" : "Portugaise"}`, Flag: PT },
  {
    value: "GB",
    label: `${country ? "Royaume-Uni" : "Britannique"}`,
    Flag: GB,
  },
  { value: "IE", label: `${country ? "Irlande" : "Irlandaise"}`, Flag: IE },
  { value: "BE", label: `${country ? "Belgique" : "Belge"}`, Flag: BE },
  { value: "NL", label: `${country ? "Pays-Bas" : "Néerlandaise"}`, Flag: NL },
  {
    value: "LU",
    label: `${country ? "Luxembourg" : "Luxembourgeoise"}`,
    Flag: LU,
  },
  { value: "CH", label: `${country ? "Suisse" : "Suisse"}`, Flag: CH },
  { value: "AT", label: `${country ? "Autriche" : "Autrichienne"}`, Flag: AT },
  { value: "GR", label: `${country ? "Grèce" : "Grecque"}`, Flag: GR },
  { value: "DK", label: `${country ? "Danemark" : "Danoise"}`, Flag: DK },
  { value: "SE", label: `${country ? "Suède" : "Suédoise"}`, Flag: SE },
  { value: "NO", label: `${country ? "Norvège" : "Norvégienne"}`, Flag: NO },
  { value: "FI", label: `${country ? "Finlande" : "Finlandaise"}`, Flag: FI },
  { value: "PL", label: `${country ? "Pologne" : "Polonaise"}`, Flag: PL },
  { value: "CZ", label: `${country ? "Tchéquie" : "Tchèque"}`, Flag: CZ },
  { value: "SK", label: `${country ? "Slovaquie" : "Slovaque"}`, Flag: SK },
  { value: "HU", label: `${country ? "Hongrie" : "Hongroise"}`, Flag: HU },
  { value: "RO", label: `${country ? "Roumanie" : "Roumaine"}`, Flag: RO },
  { value: "BG", label: `${country ? "Bulgarie" : "Bulgare"}`, Flag: BG },
  { value: "HR", label: `${country ? "Croatie" : "Croate"}`, Flag: HR },
  { value: "SI", label: `${country ? "Slovène" : "Slovène"}`, Flag: SI },
  { value: "EE", label: `${country ? "Estonie" : "Estonienne"}`, Flag: EE },
  { value: "LV", label: `${country ? "Lettonie" : "Lettone"}`, Flag: LV },
  { value: "LT", label: `${country ? "Lituanie" : "Lituanienne"}`, Flag: LT },
  { value: "MT", label: `${country ? "Malte" : "Maltaise"}`, Flag: MT },
  { value: "CY", label: `${country ? "Chypre" : "Chypriote"}`, Flag: CY },
  { value: "IS", label: `${country ? "Islande" : "Islandaise"}`, Flag: IS },
  { value: "IL", label: `${country ? "Israël" : "Israélienne"}`, Flag: IL },
  { value: "US", label: `${country ? "États-Unis" : "Américaine"}`, Flag: US },
];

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
