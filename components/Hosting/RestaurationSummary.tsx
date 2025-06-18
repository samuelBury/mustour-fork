import { UtensilsCrossed } from "lucide-react";
import { useRestaurantInfo } from "@/hooks/useRestaurantInfo";
import { Fragment } from "react";

interface RestaurantSummaryProps {
  periodId?: string;
  subPeriodId?: string;
}

export default function RestaurantSummary({
  periodId,
  subPeriodId,
}: RestaurantSummaryProps) {
  const { summary, isLoading } = useRestaurantInfo({ periodId, subPeriodId });

  if (isLoading) {
    return (
      <div className={`flex items-center gap-2 text-sm text-gray-400 `}>
        <UtensilsCrossed className="w-4 h-4 text-gray-300 animate-pulse" />
        <span className="font-medium">Chargement...</span>
      </div>
    );
  }

  if (!summary || summary.length === 0) {
    return (
      <div className={`flex items-center gap-2 text-sm text-gray-400 `}>
        <UtensilsCrossed className="w-4 h-4 text-gray-300" />
        <span className="font-medium">Aucune restauration configurée</span>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
          <UtensilsCrossed className="w-4 h-4 text-orange-600" />
        </div>
        <span className="text-base font-bold text-gray-800">
          Restauration configurée
        </span>
      </div>
      <div className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-100 to-red-100 text-orange-800 px-4 py-2 rounded-xl text-sm font-semibold border-2 border-orange-200 shadow-sm hover:shadow-md transition-shadow">
        {summary.map((item, index) => (
          <Fragment key={index}>
            <span className="font-bold">{item.label}</span>
            {index < summary.length - 1 && (
              <span className="text-orange-600 text-lg mx-2">|</span>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
