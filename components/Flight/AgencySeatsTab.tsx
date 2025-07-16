"use client";

import React, { useState, useMemo } from "react";
import {
  FlightWithMaxBaggageWeight,
  FlightAgencyFormData,
} from "@/types/flight";
import { SeatPurchaseItem, SeatBaggage } from "@/types/seatPurchase";
import {
  clientTypeOptions,
  seatClassOptions,
  seatCategoryOptions,
  baggageTypeOptions,
} from "@/types/seatPurchase";
import { Modal } from "@/components/ui/Modal";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";

interface AgencySeatsTabProps {
  flight: FlightWithMaxBaggageWeight;
  seatPurchases: SeatPurchaseItem[];
  agencies: FlightAgencyFormData[];
}

// Définition de ReadOnlyBaggageModal - uniquement pour afficher les informations
interface ReadOnlyBaggageModalProps {
  isOpen: boolean;
  onClose: () => void;
  baggages: SeatBaggage[];
}

const ReadOnlyBaggageModal: React.FC<ReadOnlyBaggageModalProps> = ({
  isOpen,
  onClose,
  baggages,
}) => {
  // Obtenir le libellé du type de bagage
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
      title="Détails des bagages"
      classNames={{
        content: "max-w-4xl",
      }}
    >
      <div className="border-t-4 border-[#004b80] bg-white shadow">
        <div className="bg-[#004b80] text-white py-2 px-4">
          <h3 className="text-lg text-white font-semibold">Bagages</h3>
        </div>

        <div className="p-4">
          {baggages.length === 0 ? (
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
                  </tr>
                </thead>
                <tbody>
                  {baggages.map((baggage, idx) => (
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

// Structure pour le suivi des boutons modaux de bagages ouverts
interface ModalState {
  isOpen: boolean;
  agencyId: string;
  seatId: string;
  baggages: SeatBaggage[];
}

const AgencySeatsTab: React.FC<AgencySeatsTabProps> = ({
  flight,
  seatPurchases,
  agencies,
}) => {
  // État pour suivre quelle modal est ouverte
  const [baggageModal, setBaggageModal] = useState<ModalState>({
    isOpen: false,
    agencyId: "",
    seatId: "",
    baggages: [],
  });

  // Organisez les données par agence
  const agencySeatsData = useMemo(() => {
    return agencies.map((agency) => {
      const seats = agency.flightAgencySeats || [];
      return {
        agency,
        seats: seats.map((seat) => {
          // Trouver l'achat de siège correspondant
          const seatPurchase = seatPurchases.find(
            (sp) => sp.id === seat.seatPurchaseId
          );
          return {
            ...seat,
            seatPurchase,
            // Récupérer les bagages du seatPurchase si disponible
            baggages: seatPurchase?.seatBaggages || [],
          };
        }),
      };
    });
  }, [agencies, seatPurchases]);

  // Calculer le nombre de bagages à main et en soute pour un siège spécifique
  const calculateBaggageCounts = (baggages: SeatBaggage[]) => {
    const handLuggageCount = baggages
      .filter((b) => b.baggageType === "handLuggage")
      .reduce((acc, b) => acc + (b.weight || 0), 0);
    const holdLuggageCount = baggages
      .filter((b) => b.baggageType === "holdLuggage")
      .reduce((acc, b) => acc + (b.weight || 0), 0);
    return { handLuggageCount, holdLuggageCount };
  };

  // Gestionnaire pour ouvrir la modal de bagages
  const handleOpenBaggageModal = (
    agencyId: string,
    seatId: string,
    baggages: SeatBaggage[]
  ) => {
    setBaggageModal({
      isOpen: true,
      agencyId,
      seatId,
      baggages,
    });
  };

  // Gestionnaire pour fermer la modal de bagages
  const handleCloseBaggageModal = () => {
    setBaggageModal({
      ...baggageModal,
      isOpen: false,
    });
  };

  // Obtenir l'étiquette correspondant à une valeur d'énumération
  const getLabelForValue = (
    value: string,
    options: { value: string; label: string }[]
  ): string => {
    return options.find((opt) => opt.value === value)?.label || value;
  };

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <h2 className="text-xl font-bold text-gray-800 p-4 border-b">
        Sièges par Agences
      </h2>

      {agencySeatsData.length === 0 ? (
        <div className="p-6 text-center">
          <p className="text-gray-500">
            Aucune agence avec des sièges attribués
          </p>
        </div>
      ) : (
        <div className="space-y-6 p-4">
          {agencySeatsData.map(({ agency, seats }) => (
            <BlockTitle
              key={agency.id}
              title={agency.agencyName}
              icon={<i className="icon-building"></i>}
              color="#C7B198"
              rightElementOutside={
                <>
                  <div className="flex items-center justify-center p-3 bg-white rounded-md shadow-sm">
                    <LabelBlock
                      className={{
                        label:
                          "bg-primary-1000 after:bg-primary-1000 text-black-500 w-fit",
                      }}
                      label="Nom de l'agence"
                    >
                      <div className="flex items-center gap-2 px-4">
                        {agency.agencyName}
                      </div>
                    </LabelBlock>
                  </div>
                  {agency.responsibleName && (
                    <div className="flex items-center justify-center p-3 bg-white rounded-md shadow-sm">
                      <LabelBlock
                        className={{
                          label:
                            "bg-primary-1000 after:bg-primary-1000 text-black-500 w-fit",
                        }}
                        label="Nom du responsable"
                      >
                        <div className="flex items-center gap-2 px-4">
                          {agency.responsibleName}
                          {agency.responsibleRole && (
                            <div className="text-sm text-gray-500">
                              ({agency.responsibleRole})
                            </div>
                          )}
                        </div>
                      </LabelBlock>
                    </div>
                  )}
                </>
              }
              classNames={{
                container: "bg-white shadow-md rounded-lg",
                titleContainer: "px-6 py-4",
                content: "px-6 py-4 border-t",
                rightElementOutside:
                  "justify-start ml-6 flex items-center gap-4",
              }}
              defaultFolded={false}
            >
              {seats.length === 0 ? (
                <p className="text-gray-500 italic">
                  Aucun siège attribué à cette agence
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-primary-950 text-white">
                      <tr>
                        <th className="py-2 px-3 text-sm border text-center">
                          Type client
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Catégorie
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Classe
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Prix de Base
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Taxe Aéroport
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Prix de Vente
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Nombre places
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Plan avion
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Bagages
                        </th>
                        <th className="py-2 px-3 text-sm border text-center">
                          Rétrocessions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {seats.map((seat) => {
                        const { handLuggageCount, holdLuggageCount } =
                          calculateBaggageCounts(seat.baggages);

                        return (
                          <tr key={seat.id} className="border-b">
                            <td className="py-2 px-3 text-center">
                              {getLabelForValue(
                                seat.clientType || "adult",
                                clientTypeOptions
                              )}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {getLabelForValue(
                                seat.category || "standard",
                                seatCategoryOptions
                              )}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {getLabelForValue(
                                seat.seatClass,
                                seatClassOptions
                              )}
                            </td>
                            <td className="py-2 px-3 text-center font-medium">
                              {seat.basePrice?.toLocaleString("fr-FR")} €
                            </td>
                            <td className="py-2 px-3 text-center">
                              {seat.airportTax?.toLocaleString("fr-FR")} €
                            </td>
                            <td className="py-2 px-3 text-center font-medium">
                              {seat.sellingPrice?.toLocaleString("fr-FR")} €
                            </td>
                            <td className="py-2 px-3 text-center">
                              {seat.quantityBase}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className="text-lg">✈️</span>
                            </td>
                            <td className="py-2 px-3 text-center">
                              <Button
                                type="button"
                                onClick={() =>
                                  handleOpenBaggageModal(
                                    agency.id,
                                    seat.id,
                                    seat.baggages
                                  )
                                }
                                variant="transparent"
                                className="w-full flex items-center justify-center p-0 rounded"
                              >
                                <div className="flex flex-col items-center">
                                  <span className="text-sm">
                                    {handLuggageCount} kg
                                  </span>
                                  <span className="mx-1">👜</span>
                                </div>
                                <div className="flex flex-col items-center">
                                  <span className="text-sm">
                                    {holdLuggageCount} kg
                                  </span>
                                  <span className="mx-1">🧳</span>
                                </div>
                              </Button>
                            </td>
                            <td className="py-2 px-3 text-center">
                              <div className="flex justify-center gap-1">
                                <span>🚨</span>
                                <span>🗓️</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </BlockTitle>
          ))}
        </div>
      )}

      {/* Modal de bagages en lecture seule */}
      <ReadOnlyBaggageModal
        isOpen={baggageModal.isOpen}
        onClose={handleCloseBaggageModal}
        baggages={baggageModal.baggages}
      />
    </div>
  );
};

export default AgencySeatsTab;
