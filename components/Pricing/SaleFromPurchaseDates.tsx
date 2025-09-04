import React from "react";
import { Calendar, Check } from "lucide-react";

interface SaleFromPurchaseDatesProps {
  dates: {
    id: string;
    date: Date;
    isActive: boolean;
    hasData: boolean;
    readonly?: boolean;
  }[];
  activeDateId: string;
  onSelectDate: (id: string) => void;
}

const SaleFromPurchaseDates: React.FC<SaleFromPurchaseDatesProps> = ({
  dates,
  activeDateId,
  onSelectDate,
}) => {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  };

  if (dates.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
        <p className="text-yellow-800">
          Aucune date d'achat configurée. Veuillez d'abord configurer les dates dans l'onglet Achat.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Dates de vente (basées sur l'achat)
        </h3>
        <p className="text-sm text-gray-600 mt-1">
          Sélectionnez une date pour configurer les prix de vente
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {dates.map((date) => (
          <div
            key={date.id}
            className={`relative border rounded-lg p-3 cursor-pointer transition-all ${
              date.isActive
                ? "border-blue-500 bg-blue-50 shadow-sm"
                : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
            }`}
            onClick={() => onSelectDate(date.id)}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <p className="font-medium text-gray-900">
                  {formatDate(date.date)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Date de vente
                </p>
              </div>
              {date.hasData && (
                <div className="ml-2">
                  <div className="bg-green-100 text-green-600 p-1 rounded">
                    <Check className="w-4 h-4" />
                  </div>
                </div>
              )}
            </div>

            {date.isActive && (
              <div className="absolute inset-0 border-2 border-blue-500 rounded-lg pointer-events-none"></div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 text-sm text-gray-500">
        <p>
          Ces dates correspondent aux dates d'achat configurées. 
          Les prix de vente doivent être définis pour chaque date.
        </p>
      </div>
    </div>
  );
};

export default SaleFromPurchaseDates;