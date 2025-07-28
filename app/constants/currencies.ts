// Options de devise pour les vols
export const currencyOptions = [
  { value: "all", label: "Toutes" },
  { value: "EUR", label: "EUR (€)" },
  { value: "USD", label: "USD ($)" },
  { value: "GBP", label: "GBP (£)" },
  { value: "CHF", label: "CHF" },
  { value: "CAD", label: "CAD (C$)" },
  { value: "MAD", label: "MAD" },
  { value: "DZD", label: "DZD" },
  { value: "TND", label: "TND" },
];

// Symboles de devises
export const currencySymbols: Record<string, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  CHF: "CHF",
  CAD: "C$",
  MAD: "MAD",
  DZD: "DZD",
  TND: "TND",
};

// Fonction pour obtenir le symbole d'une devise
export const getCurrencySymbol = (currency: string): string => {
  return currencySymbols[currency] || currency;
};
