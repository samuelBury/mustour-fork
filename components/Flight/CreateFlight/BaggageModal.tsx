import React, { useState, useEffect, useMemo } from "react";
import { Modal } from "@/components/ui/Modal";
import { UseFormSetValue, UseFormGetValues } from "react-hook-form";
import {
  BaggageType,
  SeatBaggage,
  baggageTypeOptions,
} from "@/types/seatPurchase";
import { FlightFormData } from "@/types/flight";
import { Trash2 } from "lucide-react";
import Image from "next/image";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";

interface BaggageModalProps {
  isOpen: boolean;
  onClose: () => void;
  index: number;
  setValue: UseFormSetValue<FlightFormData>;
  getValues: UseFormGetValues<FlightFormData>;
}

const BaggageModal: React.FC<BaggageModalProps> = ({
  isOpen,
  onClose,
  index,
  setValue,
  getValues,
}) => {
  const [newBaggageType, setNewBaggageType] =
    useState<BaggageType>("handLuggage");
  const [customType, setCustomType] = useState("");
  const [weight, setWeight] = useState<string>("10");
  const [price, setPrice] = useState<string>("0");
  const [isIncluded, setIsIncluded] = useState(true);
  const [seatBaggages, setSeatBaggages] = useState<SeatBaggage[]>([]);

  useEffect(() => {
    if (isOpen) {
      const currentBaggages =
        getValues(`seatPurchases.${index}.seatBaggages`) || [];
      setSeatBaggages(currentBaggages);
    }
  }, [isOpen, index, getValues]);

  const handleBaggageTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedType = e.target.value as BaggageType;
    setNewBaggageType(selectedType);

    const option = baggageTypeOptions.find((opt) => opt.value === selectedType);
    if (option) {
      setWeight(String(option.defaultWeight));
      setPrice(String(option.defaultPrice));
      setIsIncluded(option.defaultIncluded);
    }
  };

  const handleAddBaggage = () => {
    const parsedWeight = parseFloat(weight);
    const parsedPrice = parseFloat(price);

    if (
      (newBaggageType === "custom" && !customType.trim()) ||
      isNaN(parsedWeight) ||
      parsedWeight <= 0
    ) {
      return;
    }

    const newBaggage: SeatBaggage = {
      baggageType: newBaggageType,
      weight: parsedWeight,
      isIncluded,
      price: isIncluded ? 0 : parsedPrice || 0,
      customType: newBaggageType === "custom" ? customType : undefined,
    };

    const updatedBaggages = [...seatBaggages, newBaggage];
    setSeatBaggages(updatedBaggages);
    setValue(`seatPurchases.${index}.seatBaggages`, updatedBaggages);
    resetForm();
  };

  const resetForm = () => {
    setNewBaggageType("handLuggage");
    setCustomType("");
    setWeight("10");
    setPrice("0");
    setIsIncluded(true);
  };

  const handleRemoveBaggage = (baggageIndex: number) => {
    const updatedBaggages = seatBaggages.filter((_, i) => i !== baggageIndex);
    setSeatBaggages(updatedBaggages);
    setValue(`seatPurchases.${index}.seatBaggages`, updatedBaggages);
  };

  const getBaggageTypeLabel = (baggage: SeatBaggage): string => {
    const typeLabel =
      baggageTypeOptions.find((opt) => opt.value === baggage.baggageType)
        ?.label || baggage.baggageType;

    if (baggage.baggageType === "custom" && baggage.customType) {
      return baggage.customType;
    }

    return typeLabel;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Gestion des bagages"
      classNames={{
        content: "max-w-4xl",
      }}
    >
      <div className="space-y-6">
        {/* Liste des bagages existants */}
        <div className="border-t-4 border-[#004b80] bg-white shadow">
          <div className="bg-[#004b80] text-white py-2 px-4">
            <h3 className="text-lg text-white font-semibold">Bagages</h3>
          </div>

          <div className="p-4">
            {seatBaggages.length === 0 ? (
              <p className="text-gray-500 italic">Aucun bagage ajouté</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white border-collapse">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="py-2 px-3 text-sm border border-gray-300 text-left">
                        Type
                      </th>
                      <th className="py-2 px-3 text-sm border border-gray-300 text-center">
                        Poids (kg)
                      </th>
                      <th className="py-2 px-3 text-sm border border-gray-300 text-center">
                        Inclus
                      </th>
                      <th className="py-2 px-3 text-sm border border-gray-300 text-center">
                        Prix
                      </th>
                      <th className="py-2 px-3 text-sm border border-gray-300 text-center">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {seatBaggages.map((baggage, idx) => (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="py-2 px-3 border border-gray-300">
                          {getBaggageTypeLabel(baggage)}
                        </td>
                        <td className="py-2 px-3 text-center border border-gray-300">
                          {baggage.weight} kg
                        </td>
                        <td className="py-2 px-3 text-center border border-gray-300">
                          {baggage.isIncluded ? (
                            <span className="text-green-600">✓</span>
                          ) : (
                            <span className="text-red-600">✗</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center border border-gray-300">
                          {baggage.isIncluded ? "—" : `${baggage.price} €`}
                        </td>
                        <td className="py-2 px-3 text-center border border-gray-300">
                          <button
                            type="button"
                            onClick={() => handleRemoveBaggage(idx)}
                            className="text-red-600 hover:text-red-800 p-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Formulaire d'ajout de bagage */}
        <div className="border-t-4 border-[#004b80] bg-white shadow">
          <div className="bg-[#004b80] text-white py-2 px-4">
            <h3 className="text-lg text-white font-semibold">
              Ajouter un bagage
            </h3>
          </div>

          <div className="p-4">
            <div className="flex flex-wrap items-start gap-2">
              {/* Type de bagage */}
              <div className="flex-1 min-w-[180px]">
                <label
                  htmlFor="baggageType"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Type
                </label>
                <Select
                  //   id="baggageType"
                  value={newBaggageType}
                  onChange={handleBaggageTypeChange}
                  className="w-full p-2 border rounded"
                  options={baggageTypeOptions}
                />
              </div>

              {/* Nom personnalisé */}
              {newBaggageType === "custom" && (
                <div className="flex-1 min-w-[180px]">
                  <label
                    htmlFor="customType"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Nom
                  </label>
                  <Input
                    id="customType"
                    type="text"
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    className="w-full p-2 border rounded"
                    placeholder="Ex: Vélo, équipement sportif..."
                  />
                </div>
              )}

              {/* Poids */}
              <div className="w-24">
                <label
                  htmlFor="weight"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Poids (kg)
                </label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>

              {/* Inclus */}
              <div className="flex-1 justify-between flex flex-col min-w-[150px]">
                <label
                  htmlFor="isIncluded"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Inclus
                </label>
                <div className="flex">
                  <Input
                    id="isIncluded"
                    type="checkbox"
                    checked={isIncluded}
                    onChange={(e) => setIsIncluded(e.target.checked)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                  />
                  <label
                    htmlFor="isIncluded"
                    className="ml-2 block text-sm text-gray-700"
                  >
                    Inclus dans le prix
                  </label>
                </div>
              </div>

              {/* Prix */}
              {!isIncluded && (
                <div className="w-24">
                  <label
                    htmlFor="price"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Prix (€)
                  </label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full p-2 border rounded"
                  />
                </div>
              )}

              {/* Bouton d'ajout */}
              <div>
                <Image
                  src="/images/icone-plus.png"
                  width={30}
                  height={30}
                  alt="icone"
                  onClick={handleAddBaggage}
                  className="cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded"
          >
            Fermer
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default BaggageModal;
