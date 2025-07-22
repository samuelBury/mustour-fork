import React from "react";
import { Package, ShoppingCart, Building } from "lucide-react";
import { PricingType } from "@prisma/client";
import { pricingTypeLabels } from "@/types/hosting";

interface PricingContextHeaderProps {
  periodName?: string;
  periodStartDate?: Date;
  periodEndDate?: Date;
  pricingType: PricingType;
  className?: string;
  roomInfo?: string;
}

const PricingContextHeader: React.FC<PricingContextHeaderProps> = ({
  periodName,
  periodStartDate,
  periodEndDate,
  pricingType,
  className = "",
  roomInfo,
}) => {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  };

  const getTypeIcon = (type: PricingType) => {
    switch (type) {
      case PricingType.SALE:
        return <ShoppingCart className="w-6 h-6" />;
      case PricingType.PURCHASE:
        return <Package className="w-6 h-6" />;
      case PricingType.ALLOTMENT:
        return <Building className="w-6 h-6" />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`p-4 bg-gray-50 rounded border-l-4 border-blue-500 ${className}`}
    >
      <div className="text-lg text-gray-700 flex items-center gap-3">
        <span className="text-xl">📅</span>
        {periodName ? (
          <span className="font-medium">Période : {periodName}</span>
        ) : (
          <span className="font-medium">Période</span>
        )}
        {periodStartDate && periodEndDate && (
          <span className="text-gray-600">
            ({formatDate(periodStartDate)} - {formatDate(periodEndDate)})
          </span>
        )}
        {roomInfo && <span className="text-gray-600"> - {roomInfo}</span>}
      </div>
      <div className="text-lg text-gray-700 flex items-center gap-3 mt-2">
        {getTypeIcon(pricingType)}
        <span className="font-medium">
          Mode : {pricingTypeLabels[pricingType]}
        </span>
      </div>
    </div>
  );
};

export default PricingContextHeader;
