import {
  addMonths as dfAddMonths,
  isBefore as dfIsBefore,
  format,
} from "date-fns";
import { isWithinInterval, startOfDay, endOfDay } from "date-fns";

export function isDateInInterval(
  date: Date,
  interval: { start: Date; end: Date }
): boolean {
  return isWithinInterval(date, {
    start: startOfDay(interval.start),
    end: endOfDay(interval.end),
  });
}

export function addMonths(date: Date, months: number): Date {
  return dfAddMonths(date, months);
}

export function isBefore(date1: Date, date2: Date): boolean {
  return dfIsBefore(date1, date2);
}

export const ageByDate = (date: string | Date) => {
  if (typeof date === "string") {
    date = new Date(date);
  }
  const today = new Date();

  let age = today.getFullYear() - date.getFullYear();

  // Vérifie si l'anniversaire est déjà passé cette année
  const birthdayThisYear = new Date(
    today.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  if (today < birthdayThisYear) {
    age--; // Si l'anniversaire n'est pas encore arrivé, on enlève 1
  }

  return age;
};

export const formatDate = (
  date: Date | string,
  formatString: string = "dd/MM/yyyy"
) => {
  if (!(date instanceof Date)) {
    return date;
  }
  if (typeof date === "string") {
    date = new Date(date);
  }
  return format(date, formatString);
};

export function formatDateIntl(date: Date): string {
  if (!date) return "";

  const options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  };

  return new Date(date).toLocaleDateString("fr-FR", options);
}

export const formatDateToISO = (date: Date) => {
  if (date instanceof Date) {
    return date.toISOString().split("T")[0];
  }
  return date;
};

export const formatFullDate = (date: Date | string): string => {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(date);
  }
};
