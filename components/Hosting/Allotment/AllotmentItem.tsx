import React from "react";
import { Plus, Trash2, Calendar, Building2 } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import BlockTitle from "@/components/BlockTitle";
import AllotmentSubPeriod from "./AllotmentSubPeriod";
import { AllotmentData } from "@/types/hostingPricing";
import { useAllotmentContext } from "@/contexts/AllotmentContext";
import { format } from "date-fns";
import RoomSelector from "./RoomSelector";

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
    handleUpdateSubPeriod,
    handleRemoveSubPeriod,
    handleUpdateSubPeriodRoomSelection,
    availableRooms,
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
        <div className="bg-info-100 p-4 rounded-lg space-y-4">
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
          </div>
        </div>

        {/* Grouper chaque sous-période avec ses dates et chambres */}
        <div className="space-y-6">
          {allotment.subPeriods.map((subPeriod, subPeriodIndex) => (
            <div
              key={`subperiod-${subPeriodIndex}`}
              className="border border-gray-200 rounded-lg p-4 bg-gray-50"
            >
              {/* En-tête de la sous-période avec dates et sélection de chambres */}
              <div className="mb-4 pb-4 border-b border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-semibold text-gray-800 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    Sous-période {subPeriodIndex + 1}
                  </h5>
                  <Button
                    variant="transparent"
                    size="sm"
                    onClick={() =>
                      handleRemoveSubPeriod(allotmentIndex, subPeriodIndex)
                    }
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <LabelBlock
                    label="Date début"
                    error={getFieldError?.(
                      `allotments.${allotmentIndex}.subPeriods.${subPeriodIndex}.startDate`
                    )}
                  >
                    <Input
                      type="date"
                      value={format(subPeriod.startDate, "yyyy-MM-dd")}
                      min={
                        periodStartDate
                          ? format(periodStartDate, "yyyy-MM-dd")
                          : undefined
                      }
                      max={
                        periodEndDate
                          ? format(periodEndDate, "yyyy-MM-dd")
                          : undefined
                      }
                      onChange={(e) =>
                        handleUpdateSubPeriod(
                          allotmentIndex,
                          subPeriodIndex,
                          "startDate",
                          e.target.value
                        )
                      }
                    />
                  </LabelBlock>
                  
                  <LabelBlock
                    label="Date fin"
                    error={getFieldError?.(
                      `allotments.${allotmentIndex}.subPeriods.${subPeriodIndex}.endDate`
                    )}
                  >
                    <Input
                      type="date"
                      value={format(subPeriod.endDate, "yyyy-MM-dd")}
                      min={
                        periodStartDate
                          ? format(periodStartDate, "yyyy-MM-dd")
                          : undefined
                      }
                      max={
                        periodEndDate
                          ? format(periodEndDate, "yyyy-MM-dd")
                          : undefined
                      }
                      onChange={(e) =>
                        handleUpdateSubPeriod(
                          allotmentIndex,
                          subPeriodIndex,
                          "endDate",
                          e.target.value
                        )
                      }
                    />
                  </LabelBlock>
                  
                  <RoomSelector
                    availableRooms={availableRooms}
                    selectedRoomIds={subPeriod.selectedRoomIds}
                    onSelectionChange={(selectedRoomIds) =>
                      handleUpdateSubPeriodRoomSelection(
                        allotmentIndex,
                        subPeriodIndex,
                        selectedRoomIds
                      )
                    }
                  />
                </div>
              </div>

              {/* Détails des chambres pour cette sous-période */}
              <AllotmentSubPeriod
                subPeriod={subPeriod}
                subPeriodIndex={subPeriodIndex}
                allotmentIndex={allotmentIndex}
              />
            </div>
          ))}
        </div>
      </div>
    </BlockTitle>
  );
};

export default AllotmentItem;
