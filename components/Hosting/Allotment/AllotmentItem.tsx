import React from "react";
import { Plus, Trash2, Calendar, Building2 } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import AllotmentSubPeriod from "./AllotmentSubPeriod";
import { AllotmentData } from "@/types/hostingPricing";
import { useAllotmentContext } from "@/contexts/AllotmentContext";

interface AllotmentItemProps {
  allotment: AllotmentData;
  allotmentIndex: number;
}

const AllotmentItem: React.FC<AllotmentItemProps> = ({
  allotment,
  allotmentIndex,
}) => {
  const {
    periodStartDate,
    periodEndDate,
    getFieldError,
    handleUpdateAllotment,
    handleAddSubPeriod,
    handleRemoveAllotment,
  } = useAllotmentContext();

  return (
    <BlockTitle
      title={`Allotement ${allotmentIndex + 1}${
        allotment.companyName ? ` - ${allotment.companyName}` : ""
      }`}
      classNames={{
        title: "text-lg text-white font-bold",
      }}
      forceCanBeFolded
      rightElementOutside={
        <div className="flex items-center gap-4 pl-4">
          <span> Date de début : {periodStartDate?.toLocaleDateString()}</span>
          <span> Date de fin : {periodEndDate?.toLocaleDateString()}</span>

          <Trash2
            onClick={() => handleRemoveAllotment(allotmentIndex)}
            className="w-4 h-4 text-red-500 cursor-pointer"
          />
        </div>
      }
    >
      <div className="space-y-4 bg-white p-6 rounded-lg">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-gray-600" />
          <LabelBlock
            error={
              getFieldError?.(`allotments.${allotmentIndex}.companyName`) ||
              allotment.companyNameError
            }
            label="Société"
            className={{ containerOuter: "w-80" }}
          >
            <Input
              value={allotment.companyName}
              onChange={(e) =>
                handleUpdateAllotment(
                  allotmentIndex,
                  "companyName",
                  e.target.value
                )
              }
              placeholder="Nom de la société"
            />
          </LabelBlock>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="font-medium text-gray-700 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Périodes d'allotement
            </h4>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleAddSubPeriod(allotmentIndex)}
              className="text-sm"
            >
              <Plus className="w-3 h-3 mr-1" />
              Ajouter une période
            </Button>
          </div>

          {allotment.subPeriods.map((subPeriod, subPeriodIndex) => (
            <AllotmentSubPeriod
              key={subPeriodIndex}
              subPeriod={subPeriod}
              subPeriodIndex={subPeriodIndex}
              allotmentIndex={allotmentIndex}
              canRemove={allotment.subPeriods.length > 1}
            />
          ))}
        </div>
      </div>
    </BlockTitle>
  );
};

export default AllotmentItem;
