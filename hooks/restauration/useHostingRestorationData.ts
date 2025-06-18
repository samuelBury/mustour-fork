import useSWR from "swr";
import { RestorationLine } from "@/types/restoration";

const fetcher = (url: string) =>
  fetch(url).then(async (res) => {
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Erreur ${res.status}: ${errorText}`);
    }
    return res.json();
  });

interface UseHostingRestorationDataProps {
  periodId?: string;
  subPeriodId?: string;
}

export function useHostingRestorationData({
  periodId,
  subPeriodId,
}: UseHostingRestorationDataProps) {
  const url = subPeriodId
    ? `/api/meals/subPeriod?subPeriodId=${subPeriodId}`
    : periodId
    ? `/api/meals?periodId=${periodId}`
    : null;

  const { data, error, mutate, isLoading } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
  });

  const restorationLines: RestorationLine[] = data?.data?.restorationLines || [];

  return {
    restorationLines,
    isLoading: isLoading && (periodId !== undefined || subPeriodId !== undefined),
    error,
    mutate,
  };
}