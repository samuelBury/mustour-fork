import { addMonths as dfAddMonths, isBefore as dfIsBefore } from "date-fns";

export function addMonths(date: Date, months: number): Date {
  return dfAddMonths(date, months);
}

export function isBefore(date1: Date, date2: Date): boolean {
  return dfIsBefore(date1, date2);
}

export const ageByDate = (date: string | Date) => {
  if (!window) return 0;
  if (typeof date === "string") {
    date = new Date(date);
  }
  const today = new Date();
  const age = today.getFullYear() - date.getFullYear();
  return age;
};
