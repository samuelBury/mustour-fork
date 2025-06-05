import { hostingTypeOptions } from "@/types/hosting";

export const starsOptions = [
  { label: "1 étoile", value: 1 },
  { label: "2 étoiles", value: 2 },
  { label: "3 étoiles", value: 3 },
  { label: "4 étoiles", value: 4 },
  { label: "5 étoiles", value: 5 },
];

export const numberOfRoomsOptions = [
  { label: "Nombre de chambres", value: "rooms" },
  { label: "Nombre suites", value: "suite" },
];

export const typeOfPlaceOptions = [
  { label: "Luxe", value: "luxe" },
  { label: "Moyen", value: "moyen" },
  { label: "Budget", value: "budget" },
];

export const exchangeRateOptions = [
  { label: "Euro", value: "EUR" },
  { label: "Dollar", value: "USD" },
  { label: "Pound", value: "GBP" },
  { label: "Yen", value: "JPY" },
  { label: "Dinar", value: "DZD" },
  { label: "Dirham", value: "MAD" },
];

export const contactOptions = [
  { label: "Selectionner un type de ", value: "" },
  { label: "Manager", value: "Manager" },
  { label: "Directeur", value: "Directeur" },
];

export const hostingTypeSelectOptions = [
  { label: "Hotel", value: hostingTypeOptions[0] },
  { label: "Resort Hotel", value: hostingTypeOptions[1] },
  { label: "Village Vacances", value: hostingTypeOptions[2] },
];

export const baseMealOptions = [
  { value: "breakfast", label: "Petit-déjeuner" },
  { value: "halfboard", label: "Demi-pension" },
  { value: "fullboard", label: "Pension complète" },
  { value: "allinclusive", label: "All inclusive" },
  { value: "custom", label: "Repas spécial..." },
];

export const halfBoardVariants = [
  { value: "breakfast-lunch", label: "Petit-déjeuner + Déjeuner" },
  { value: "lunch-dinner", label: "Déjeuner + Dîner" },
  { value: "breakfast-dinner", label: "Petit-déjeuner + Dîner" },
];
