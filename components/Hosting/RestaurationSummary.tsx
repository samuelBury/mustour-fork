"use client";
import { UtensilsCrossed } from "lucide-react";
import { useRestaurantInfo } from "@/hooks/hosting/restauration/useRestaurantInfo";
import { useEntityAgeTypes } from "@/hooks/useEntityAgeTypes";
import { Fragment, useState } from "react";
import { Modal } from "@/components/ui/Modal";

interface RestaurantSummaryProps {
  periodId?: string;
  subPeriodId?: string;
  entityId?: string;
  period?: string;
}

export default function RestaurantSummary({
  periodId,
  subPeriodId,
  entityId,
  period = "",
}: RestaurantSummaryProps) {
  const { summary, restorationLines, isLoading } = useRestaurantInfo({
    periodId,
    subPeriodId,
  });
  const { ageTypesMap } = useEntityAgeTypes({
    entityType: "hosting",
    entityId,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLine, setSelectedLine] = useState<{
    id: string;
    label: string;
    meals: Record<
      string,
      Record<
        string,
        { buyingPrice: number; included: boolean; sellingPrice: number }
      >
    >;
  } | null>(null);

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
    <>
      <div className="flex gap-2">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
            <UtensilsCrossed className="w-4 h-4 text-orange-600" />
          </div>
          <span className="text-base font-bold text-gray-800">
            Restauration
          </span>
        </div>
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-100 to-red-100 text-orange-800 px-4 py-2 rounded-xl text-sm font-semibold border-2 border-orange-200 shadow-sm transition-shadow">
          {summary.map((item, index) => (
            <Fragment key={index}>
              <span
                onClick={() => {
                  const line = restorationLines.find(
                    (l) => l.label === item.label
                  );
                  if (line) {
                    setSelectedLine(line);
                    setIsModalOpen(true);
                  }
                }}
                className="cursor-pointer hover:bg-orange-200 px-2 py-1 rounded transition-colors font-bold"
              >
                {item.label}
              </span>
              {index < summary.length - 1 && (
                <span className="text-orange-600 text-lg mx-2">|</span>
              )}
            </Fragment>
          ))}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          selectedLine?.label + " - " + period || "Détails de la restauration"
        }
        classNames={{
          content: "max-w-4xl",
        }}
      >
        {selectedLine && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-4">
              {Object.entries(selectedLine.meals).map(
                ([mealType, mealData]) => (
                  <div
                    key={mealType}
                    className="border rounded-lg p-4 flex-1 min-w-64"
                  >
                    <h5 className="font-semibold text-lg mb-3 capitalize">
                      {mealType.replace("-", " ")}
                    </h5>
                    <div className="grid gap-2">
                      {Object.entries(mealData).map(
                        ([ageTypeId, priceData]) => {
                          const ageType = ageTypesMap[ageTypeId];
                          return (
                            <div
                              key={ageTypeId}
                              className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded gap-2"
                            >
                              <span className="font-medium">
                                {ageType?.label || "Type d'âge inconnu"}
                              </span>
                              <span className="font-bold text-orange-600">
                                {priceData.sellingPrice}€
                              </span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
