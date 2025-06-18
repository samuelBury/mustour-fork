import useSWR from "swr";

const fetcher = (url: string) =>
  fetch(url).then(async (res) => {
    if (!res.ok) {
      throw new Error(`Erreur ${res.status}`);
    }
    return res.json();
  });

interface RestorationLine {
  id: string;
  type: string;
  label: string;
  meals: Record<string, Record<string, any>>;
}

interface UseRestaurantInfoProps {
  periodId?: string;
  subPeriodId?: string;
}

export function useRestaurantInfo({
  periodId,
  subPeriodId,
}: UseRestaurantInfoProps) {
  const url = subPeriodId
    ? `/api/meals/subPeriod?subPeriodId=${subPeriodId}`
    : periodId
    ? `/api/meals?periodId=${periodId}`
    : null;

  const { data, error } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
  });

  const restorationLines: RestorationLine[] =
    data?.data?.restorationLines || [];

  // Créer un résumé simple des repas
  const getMealsNames = (line: RestorationLine) => {
    const mealLabels: Record<string, string> = {
      "petit-dejeuner": "P.déj",
      dejeuner: "Déj",
      diner: "Dîner",
      all: "All",
    };

    return Object.keys(line.meals)
      .map((meal) => mealLabels[meal] || meal)
      .join(", ");
  };

  // Résumé compact pour l'affichage
  const summary =
    restorationLines.length === 0
      ? null
      : restorationLines.map((line) => ({
          label: line.label,
          meals: getMealsNames(line),
        }));

  return {
    restorationLines,
    summary,
    isLoading: !data && !error && url !== null,
    error,
  };
}
