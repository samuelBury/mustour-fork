export const convertToNumber = (value: string) => {
  if (value === "" || value === undefined || value === null) return undefined;
  return Number(value);
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
};
