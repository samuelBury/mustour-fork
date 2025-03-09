export const convertToNumber = (value: string) => {
  if (value === "" || value === undefined || value === null) return undefined;
  return Number(value);
};
