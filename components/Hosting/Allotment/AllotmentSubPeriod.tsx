import React from "react";
import { Plus, Calendar } from "lucide-react";
import Button from "@/components/Button";
import AllotmentPriceDate from "./AllotmentPriceDate";
import BlockTitle from "@/components/BlockTitle";
import { useAllotmentContext } from "@/contexts/AllotmentContext";
import { format } from "date-fns";
import { AllotmentSubPeriod as AllotmentSubPeriodType } from "@/types/hostingPricing";

interface AllotmentSubPeriodProps {
  subPeriod: AllotmentSubPeriodType;
  subPeriodIndex: number;
  allotmentIndex: number;
}

const AllotmentSubPeriod: React.FC<AllotmentSubPeriodProps> = ({
  subPeriod,
  subPeriodIndex,
  allotmentIndex,
}) => {
  const { handleAddPriceDate } = useAllotmentContext();

  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <BlockTitle
        title={`Période: ${format(
          subPeriod.startDate,
          "dd/MM/yyyy"
        )} - ${format(subPeriod.endDate, "dd/MM/yyyy")}`}
        icon={<Calendar className="w-5 h-5" />}
        classNames={{
          title: "text-base font-semibold text-gray-700",
        }}
        rightElementOutside={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleAddPriceDate(allotmentIndex, subPeriodIndex)}
            className="text-sm"
          >
            <Plus className="w-3 h-3 mr-1" />
            Ajouter une date de prix
          </Button>
        }
      >
        <div className="space-y-4 mt-4">
          {!subPeriod.priceDates || subPeriod.priceDates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">Aucune date de prix définie</p>
              <p className="text-xs mt-1">
                Cliquez sur "Ajouter une date de prix" pour commencer
              </p>
            </div>
          ) : (
            subPeriod.priceDates.map((priceDate, priceDateIndex) => {
              console.log("priceDate", priceDate);
              return (
                <AllotmentPriceDate
                  key={priceDate.id || `price-date-index-${priceDateIndex}`}
                  priceDate={priceDate}
                  priceDateIndex={priceDateIndex}
                  subPeriodIndex={subPeriodIndex}
                  allotmentIndex={allotmentIndex}
                  subPeriodStartDate={subPeriod.startDate}
                  subPeriodEndDate={subPeriod.endDate}
                />
              );
            })
          )}
        </div>
      </BlockTitle>
    </div>
  );
};

export default AllotmentSubPeriod;
