import React from "react";
import { Modal } from "@/components/ui/Modal";
import { UseFormSetValue, UseFormGetValues, FieldPath } from "react-hook-form";
import { Luggage, Plus } from "lucide-react";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import { useBaggagePolicy } from "@/hooks/hosting/useBaggagePolicy";
import { StandardBaggageRow, OtherBaggageRow } from "./BaggageRows";

interface BaggagePolicyModalV2Props<T extends Record<string, unknown>> {
  isOpen: boolean;
  onClose: () => void;
  setValue: UseFormSetValue<T>;
  getValues: UseFormGetValues<T>;
  baggageFieldPath: FieldPath<T>;
  passengerInfo?: {
    type: string;
    category: string;
    seatClass: string;
  };
  flightInfo?: {
    transportNumber: string;
    transportCompany: string;
    departureDate: string;
  };
}

const BaggagePolicyModal = <T extends Record<string, unknown>>({
  isOpen,
  onClose,
  setValue,
  getValues,
  baggageFieldPath,
  passengerInfo,
  flightInfo,
}: BaggagePolicyModalV2Props<T>) => {
  const {
    standardLines,
    otherLines,
    editMode,
    handleSave,
    addStandardLine,
    addOtherLine,
    removeLine,
    toggleEditMode,
    updateStandardLine,
    updateOtherLine,
    updateWeight,
    toggleIncluded,
    updateInfo,
    updateOtherBaggageInfo,
    updateHandLuggageIcon,
  } = useBaggagePolicy({
    setValue,
    getValues,
    baggageFieldPath,
    onClose,
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      classNames={{
        content: "max-w-[85vw]",
      }}
    >
      <BlockTitle
        title="Bagages :"
        icon={<Luggage className="w-7 h-7 text-white" />}
        color="#4A90B8"
        classNames={{
          container: "bg-white shadow-md rounded-lg",
          content: "space-y-0 p-0 bg-white",
        }}
        rightElementOutside={
          <div className="flex gap-6 items-center">
            {passengerInfo && (
              <div className="flex gap-6 items-center">
                <div className="bg-gray-100 px-4 py-2 rounded border flex items-center gap-3">
                  <span className="text-base font-medium">Type :</span>
                  <span className="bg-white px-3 py-2 rounded text-base border">
                    {passengerInfo.type === "adult"
                      ? "👤 Adulte"
                      : passengerInfo.type}
                  </span>
                </div>
                <div className="bg-gray-100 px-4 py-2 rounded border flex items-center gap-3">
                  <span className="text-base font-medium">Classe :</span>
                  <span className="bg-white px-3 py-2 rounded text-base border">
                    ✈️ {passengerInfo.seatClass}
                  </span>
                </div>
                <div className="bg-gray-100 px-4 py-2 rounded border flex items-center gap-3">
                  <span className="text-base font-medium">Catégorie :</span>
                  <span className="bg-white px-3 py-2 rounded text-base border">
                    {passengerInfo.category}
                  </span>
                </div>
              </div>
            )}
          </div>
        }
      >
        <div className="bg-white">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-primary-950 text-white">
                <th className="p-6 border-r border-blue-300 text-center font-semibold">
                  <div className="text-white text-lg">Bagages à mains</div>
                  <div className="text-base text-blue-100">Nombre de kg</div>
                </th>
                <th className="p-6 border-r border-blue-300 text-center font-semibold">
                  <div className="text-white text-lg">Prix Bagages</div>
                  <div className="text-base text-blue-100">à mains</div>
                </th>
                <th className="p-6 border-r border-blue-300 text-center font-semibold">
                  <div className="text-white text-lg">Bagages en Soute</div>
                  <div className="text-base text-blue-100">Nombre de kg</div>
                </th>
                <th className="p-6 border-r border-blue-300 text-center font-semibold">
                  <div className="text-white text-lg">Prix Bagages</div>
                  <div className="text-base text-blue-100">en Soute</div>
                </th>
                <th className="p-6 text-center font-semibold">
                  <div className="text-white text-lg">Actions</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {standardLines.length > 0 ? (
                standardLines.map((line, index) => (
                  <StandardBaggageRow
                    key={line.id}
                    line={line}
                    index={index}
                    isEditing={editMode[line.id] || false}
                    onWeightChange={(type, increment) =>
                      updateWeight(line.id, type, increment)
                    }
                    onPriceChange={(type, value) => {
                      updateStandardLine(index, {
                        [type]: { ...line[type], price: value },
                      });
                    }}
                    onToggleIncluded={(type) => toggleIncluded(line.id, type)}
                    onInfoChange={(type, info) =>
                      updateInfo(line.id, type, info)
                    }
                    onIconChange={(iconValue) =>
                      updateHandLuggageIcon(line.id, iconValue)
                    }
                    onToggleEdit={() => toggleEditMode(line.id)}
                    onAdd={addStandardLine}
                    onRemove={() => removeLine(line.id)}
                    canRemove={true}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center">
                    <div className="space-y-4">
                      <p className="text-gray-500 text-lg">
                        Aucune ligne de bagages ajoutée
                      </p>
                      <Button
                        icon={Plus}
                        onClick={addStandardLine}
                        variant="primary"
                        className="bg-primary-950 hover:bg-[#3A7FA8] text-white px-6 py-3 text-base"
                      >
                        Ajouter une ligne de bagages
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Section autres bagages */}
          <div className="mt-6">
            <div className="bg-primary-950 text-white p-3 text-center font-semibold text-lg">
              Options : Autres Bagages
            </div>
            {otherLines.length > 0 ? (
              <table className="w-full border-collapse">
                <tbody>
                  {otherLines.map((line, index) => (
                    <OtherBaggageRow
                      key={line.id}
                      line={line}
                      index={index}
                      isEditing={editMode[line.id] || false}
                      onTypeChange={(value) => {
                        updateOtherLine(index, { baggageType: value });
                      }}
                      onWeightChange={(increment) =>
                        updateWeight(line.id, "otherBaggage", increment, true)
                      }
                      onPriceChange={(value) => {
                        updateOtherLine(index, {
                          otherBaggage: { ...line.otherBaggage!, price: value },
                        });
                      }}
                      onInfoChange={(info) =>
                        updateOtherBaggageInfo(line.id, info)
                      }
                      onToggleEdit={() => toggleEditMode(line.id)}
                      onAdd={addOtherLine}
                      onRemove={() => removeLine(line.id, true)}
                      canRemove={true}
                    />
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="bg-white border border-t-0 p-8 text-center">
                <div className="space-y-4">
                  <p className="text-gray-500 text-lg">
                    Aucune ligne d'autres bagages ajoutée
                  </p>
                  <Button
                    icon={Plus}
                    onClick={addOtherLine}
                    variant="primary"
                    className="bg-[#4A90B8] hover:bg-[#3A7FA8] text-white px-6 py-3 text-base"
                  >
                    Ajouter une ligne d'autres bagages
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-50 flex justify-end gap-6 p-6 border-t">
          <Button
            onClick={onClose}
            variant="secondary"
            className="px-8 py-3 text-base"
          >
            Annuler
          </Button>
          <Button
            onClick={handleSave}
            variant="primary"
            className="px-8 py-3 bg-[#4A90B8] hover:bg-[#3A7FA8] text-white text-base"
          >
            Valider
          </Button>
        </div>
      </BlockTitle>
    </Modal>
  );
};

export default BaggagePolicyModal;
