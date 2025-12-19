"use client";

import React, { useState, useCallback, useMemo } from "react";
import { X, User, Baby, XCircle } from "lucide-react";
import {
  FlightSeatPrice,
  FlightSearchResult,
} from "@/types/reservation/flightSearch";
import {
  PassengerInfo,
  FlightPassengerSelection,
  PassengerSeatAssignment,
  SelectedPriceInfo,
  isPassengerEligibleForPrice,
} from "@/types/reservation/passengerSelection";
import Checkbox from "@/components/Form/Checkbox";
import Button from "@/components/Button";
import { TableForm } from "@/components/Form/TableForm";
import { Column } from "@/types";
import { seatCategoryOptions } from "@/types/seatPurchase";
import { AgeTypeFilter } from "./AgeTypeFilter";
import { PriceCell } from "./PriceCell";

interface PassengerSelectionPanelProps {
  flightId: string;
  direction: "aller" | "retour";
  prices: FlightSeatPrice[];
  passengers: PassengerInfo[];
  currentSelection?: FlightPassengerSelection;
  onSelectionChange: (selection: FlightPassengerSelection) => void;
  onClose: () => void;
  inline?: boolean;
  // For cross-flight passenger tracking
  passengersAssignedToOtherItems?: Set<string>;
  // Flight info for display in summary
  departureCity?: string;
  arrivalCity?: string;
  departureDate?: string;
  // Snapshot complet du vol pour création du devis
  flightSnapshot?: FlightSearchResult;
  // Pour cacher le bouton confirmer (utilisé quand un bouton unique gère plusieurs panels)
  hideConfirmButton?: boolean;
  // Callback pour notifier les changements d'assignation sans confirmer
  onAssignmentsChange?: (
    assignments: PassengerSeatAssignment[],
    totalPrice: number
  ) => void;
}

interface PriceRowData {
  classCategory: string;
  seatClass: string;
  category: string;
  pricesByAge: Record<
    string,
    { price: number | null; priceInfo: SelectedPriceInfo | null }
  >;
  quantityAvailable: number;
}

interface AgeTypeInfo {
  label: string;
  minAge: number;
  maxAge: number;
  ageTypeId: string;
}

const getPassengerIcon = (type: "adult" | "child" | "baby") => {
  switch (type) {
    case "baby":
      return <Baby size={16} className="text-purple-600" />;
    case "child":
      return <User size={16} className="text-blue-600" />;
    default:
      return <User size={16} className="text-gray-600" />;
  }
};

/**
 * Construit la Map initiale des assignations de passagers
 * a partir d'une selection existante
 */
const buildInitialAssignments = (
  currentSelection: FlightPassengerSelection | undefined,
  prices: FlightSeatPrice[]
): Map<string, SelectedPriceInfo> => {
  const map = new Map<string, SelectedPriceInfo>();

  if (!currentSelection) return map;

  currentSelection.assignments.forEach((assignment) => {
    const key = `${assignment.passengerType}-${assignment.passengerIndex}`;

    // Trouver le prix correspondant pour recuperer les infos d'age
    const matchingPrice = prices.find(
      (p) =>
        p.seatClass === assignment.seatClass &&
        p.category === assignment.category &&
        p.ageTypeId === assignment.ageTypeId
    );

    if (matchingPrice) {
      map.set(key, {
        seatClass: assignment.seatClass,
        category: assignment.category,
        ageTypeId: assignment.ageTypeId,
        ageTypeLabel: assignment.ageTypeLabel,
        minAge: matchingPrice.minAge,
        maxAge: matchingPrice.maxAge,
        price: assignment.price,
        key: `${assignment.seatClass}|${assignment.category}|${assignment.ageTypeId}`,
      });
    }
  });

  return map;
};

export const PassengerSelectionPanel = ({
  flightId,
  direction,
  prices,
  passengers,
  currentSelection,
  onSelectionChange,
  onClose,
  inline = false,
  passengersAssignedToOtherItems = new Set(),
  departureCity,
  arrivalCity,
  departureDate,
  flightSnapshot,
  hideConfirmButton = false,
  onAssignmentsChange,
}: PassengerSelectionPanelProps) => {
  // État du prix sélectionné (la cellule de prix actuellement active)
  const [selectedPrice, setSelectedPrice] = useState<SelectedPriceInfo | null>(
    null
  );

  // État des filtres par ageTypeId (premier adulte sélectionné par défaut)
  const [selectedAgeTypeIds, setSelectedAgeTypeIds] = useState<string[]>(() => {
    const adultePrice = prices.find((p) => p.baseType === "adulte");
    if (adultePrice) {
      return [adultePrice.ageTypeId];
    }
    return prices.length > 0 ? [prices[0].ageTypeId] : [];
  });

  // Passenger assignments: passengerKey -> price info
  const [assignments, setAssignments] = useState<
    Map<string, SelectedPriceInfo>
  >(() => buildInitialAssignments(currentSelection, prices));

  // Filtrer les prix par ageTypeIds sélectionnés
  const filteredPrices = useMemo(() => {
    return prices.filter((p) => selectedAgeTypeIds.includes(p.ageTypeId));
  }, [prices, selectedAgeTypeIds]);

  // Group prices by class-category
  const pricesByClassAndCategory = useMemo(() => {
    const grouped: Record<string, FlightSeatPrice[]> = {};
    filteredPrices.forEach((price) => {
      const key = `${price.seatClass}-${price.category}`;
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(price);
    });
    return grouped;
  }, [filteredPrices]);

  const classCategories = useMemo(
    () => Object.keys(pricesByClassAndCategory),
    [pricesByClassAndCategory]
  );

  // Extract unique age types from filtered prices (using ageTypeId as unique key)
  const ageTypes = useMemo((): AgeTypeInfo[] => {
    const uniqueMap = new Map<string, AgeTypeInfo>();
    filteredPrices.forEach((p) => {
      // Use ageTypeId as key to handle same labels with different age ranges
      if (!uniqueMap.has(p.ageTypeId)) {
        uniqueMap.set(p.ageTypeId, {
          label: p.ageTypeLabel,
          minAge: p.minAge,
          maxAge: p.maxAge,
          ageTypeId: p.ageTypeId,
        });
      }
    });
    return Array.from(uniqueMap.values());
  }, [filteredPrices]);

  // Build table data with price info for each cell (using ageTypeId as key)
  const priceTableData = useMemo((): PriceRowData[] => {
    return classCategories.map((classCategory) => {
      const [seatClass, category] = classCategory.split("-");
      const pricesForClass = pricesByClassAndCategory[classCategory];
      const pricesByAge: Record<
        string,
        { price: number | null; priceInfo: SelectedPriceInfo | null }
      > = {};

      // Get quantityAvailable from the first available price for this class/category
      const firstPrice = pricesForClass?.find(
        (p) => p.quantityAvailable !== undefined
      );
      const quantityAvailable = firstPrice?.quantityAvailable ?? 0;

      ageTypes.forEach((age) => {
        // Use ageTypeId to find the correct price (handles same labels with different ranges)
        const price = pricesForClass?.find(
          (p) => p.ageTypeId === age.ageTypeId
        );
        if (price) {
          pricesByAge[age.ageTypeId] = {
            price: price.basePrice,
            priceInfo: {
              seatClass: price.seatClass,
              category: price.category,
              ageTypeId: price.ageTypeId,
              ageTypeLabel: price.ageTypeLabel,
              minAge: price.minAge,
              maxAge: price.maxAge,
              price: price.basePrice,
              key: `${price.seatClass}|${price.category}|${price.ageTypeId}`,
            },
          };
        } else {
          pricesByAge[age.ageTypeId] = { price: null, priceInfo: null };
        }
      });

      return {
        classCategory,
        seatClass,
        category,
        pricesByAge,
        quantityAvailable,
      };
    });
  }, [classCategories, pricesByClassAndCategory, ageTypes]);

  // Handle price cell click
  const handlePriceClick = useCallback((priceInfo: SelectedPriceInfo) => {
    setSelectedPrice((prev) =>
      prev?.key === priceInfo.key ? null : priceInfo
    );
  }, []);

  // Filter passengers: exclude those assigned to other flights
  const availablePassengers = useMemo(() => {
    return passengers.filter((passenger) => {
      const key = `${passenger.type}-${passenger.index}`;
      return !passengersAssignedToOtherItems.has(key);
    });
  }, [passengers, passengersAssignedToOtherItems]);

  // Compute eligibility for each available passenger based on selected price
  const passengerEligibilities = useMemo(() => {
    const eligibilities = new Map<
      string,
      { isEligible: boolean; reason?: string }
    >();

    availablePassengers.forEach((passenger) => {
      const key = `${passenger.type}-${passenger.index}`;

      if (!selectedPrice) {
        eligibilities.set(key, {
          isEligible: false,
          reason: "Sélectionnez un prix",
        });
        return;
      }

      const isEligible = isPassengerEligibleForPrice(passenger, selectedPrice);

      if (!isEligible) {
        eligibilities.set(key, {
          isEligible: false,
          reason: `Age non compatible (${selectedPrice.minAge}-${selectedPrice.maxAge} ans)`,
        });
      } else {
        eligibilities.set(key, { isEligible: true });
      }
    });

    return eligibilities;
  }, [availablePassengers, selectedPrice]);

  // Helper: convertit la Map des assignations en tableau
  const convertAssignmentsMapToArray = useCallback(
    (
      assignmentsMap: Map<string, SelectedPriceInfo>
    ): PassengerSeatAssignment[] => {
      const list: PassengerSeatAssignment[] = [];
      assignmentsMap.forEach((priceInfo, passengerKey) => {
        const [type, indexStr] = passengerKey.split("-");
        list.push({
          passengerType: type as "adult" | "child" | "baby",
          passengerIndex: parseInt(indexStr, 10),
          seatClass: priceInfo.seatClass,
          category: priceInfo.category,
          ageTypeId: priceInfo.ageTypeId,
          ageTypeLabel: priceInfo.ageTypeLabel,
          price: priceInfo.price,
        });
      });
      return list;
    },
    []
  );

  // Gérer le toggle de la checkbox passager
  const handlePassengerToggle = useCallback(
    (passenger: PassengerInfo) => {
      if (!selectedPrice) return;

      const key = `${passenger.type}-${passenger.index}`;

      // 1. Calculer le nouvel état AVANT setAssignments
      const newMap = new Map(assignments);
      if (newMap.has(key) && newMap.get(key)?.key === selectedPrice.key) {
        newMap.delete(key);
      } else {
        newMap.set(key, selectedPrice);
      }

      // 2. Mettre à jour l'état
      setAssignments(newMap);

      // 3. Notifier le parent (dans le event handler, pas dans le setState callback)
      if (onAssignmentsChange) {
        const assignmentsList = convertAssignmentsMapToArray(newMap);
        const newTotal = assignmentsList.reduce((sum, a) => sum + a.price, 0);
        onAssignmentsChange(assignmentsList, newTotal);
      }
    },
    [
      selectedPrice,
      assignments,
      onAssignmentsChange,
      convertAssignmentsMapToArray,
    ]
  );

  // Calculer le prix total
  const totalPrice = useMemo(() => {
    let total = 0;
    assignments.forEach((priceInfo) => {
      total += priceInfo.price;
    });
    return total;
  }, [assignments]);

  // Handle confirm
  const handleConfirm = useCallback(() => {
    const assignmentsList: PassengerSeatAssignment[] = [];

    assignments.forEach((priceInfo, passengerKey) => {
      const [type, indexStr] = passengerKey.split("-");
      assignmentsList.push({
        passengerType: type as "adult" | "child" | "baby",
        passengerIndex: parseInt(indexStr, 10),
        seatClass: priceInfo.seatClass,
        category: priceInfo.category,
        ageTypeId: priceInfo.ageTypeId,
        ageTypeLabel: priceInfo.ageTypeLabel,
        price: priceInfo.price,
      });
    });

    const selection: FlightPassengerSelection = {
      flightId,
      direction,
      assignments: assignmentsList,
      totalPrice,
      flightSnapshot,
      departureCity,
      arrivalCity,
      departureDate,
    };

    onSelectionChange(selection);
    onClose();
  }, [
    flightId,
    direction,
    assignments,
    totalPrice,
    onSelectionChange,
    onClose,
    flightSnapshot,
    departureCity,
    arrivalCity,
    departureDate,
  ]);

  // Build columns for the price table
  const priceColumns = useMemo((): Column<PriceRowData>[] => {
    const columns: Column<PriceRowData>[] = [
      {
        key: "seatClass",
        header: "Classe",
        cell: (item) => (
          <span className="font-medium capitalize">{item.seatClass}</span>
        ),
      },
      {
        key: "category",
        header: "Catégorie",
        cell: (item) => (
          <span className="capitalize">
            {seatCategoryOptions.find((c) => c.value === item.category)?.label}
          </span>
        ),
      },
    ];

    ageTypes.forEach((age) => {
      columns.push({
        key: `age_${age.ageTypeId}`,
        header: `${age.label} (${age.minAge}-${age.maxAge})`,
        cell: (item) => {
          // Use ageTypeId to access the correct price data
          const priceData = item.pricesByAge[age.ageTypeId];
          if (!priceData?.price || !priceData.priceInfo) {
            return <span className="text-gray-400">-</span>;
          }

          const isSelected = selectedPrice?.key === priceData.priceInfo.key;

          return (
            <PriceCell
              price={priceData.price}
              isSelected={isSelected}
              onClick={() => handlePriceClick(priceData.priceInfo!)}
            />
          );
        },
      });
    });

    columns.push({
      key: "totalPlace",
      header: "NB Total",
      cell: (item) => (
        <span className="text-gray-600">{item.quantityAvailable}</span>
      ),
    });

    columns.push({
      key: "disponible",
      header: "Disponible",
      cell: (item) => (
        <span className="text-green-600">{item.quantityAvailable}</span>
      ),
    });

    columns.push({
      key: "option",
      header: "Option",
      cell: (item) => <span className="text-orange-600">0</span>,
    });

    return columns;
  }, [ageTypes, selectedPrice, handlePriceClick]);

  const containerStyles = inline
    ? "bg-blue-50"
    : "bg-white border border-gray-200 rounded-lg shadow-lg p-4 mt-2";

  return (
    <div className={containerStyles}>
      {!inline && (
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-gray-800">
            Selection des passagers
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
            type="button"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>
      )}

      {/* Filtres par type d'âge */}
      <AgeTypeFilter
        prices={prices}
        selectedAgeTypeIds={selectedAgeTypeIds}
        onFilterChange={setSelectedAgeTypeIds}
      />

      <div className="flex justify-between gap-10">
        {/* Price Table */}
        <div className="text-xl flex-1">
          <TableForm<PriceRowData>
            columns={priceColumns}
            data={priceTableData}
            onAdd={() => {}}
            classNames={{
              tableClassName: "w-full",
              headerClassName: "border text-center",
              rowClassName: "border-b hover:bg-gray-50",
              cellClassName: "px-2 py-1",
            }}
          />
          {selectedPrice && (
            <div className="mt-2 text-sm text-blue-600">
              Prix sélectionné: {selectedPrice.ageTypeLabel} -{" "}
              {selectedPrice.seatClass} / {selectedPrice.category} (
              {selectedPrice.price}€)
            </div>
          )}
        </div>

        {/* Passenger List with Checkboxes */}
        <div className="text-xs space-y-2 min-w-[250px]">
          <div className="text-sm font-medium text-gray-700 mb-3">
            Passagers
          </div>
          {availablePassengers.length === 0 ? (
            <div className="text-gray-500 italic">
              Tous les passagers sont assignés à d&apos;autres vols
            </div>
          ) : (
            availablePassengers.map((passenger) => {
              const key = `${passenger.type}-${passenger.index}`;
              const assignment = assignments.get(key);
              const eligibility = passengerEligibilities.get(key);
              const isChecked = !!assignment;
              const isEligible = eligibility?.isEligible ?? false;
              const isDisabled = !selectedPrice || !isEligible;

              return (
                <div
                  key={key}
                  className={`flex items-center gap-3 p-2 rounded ${
                    isDisabled ? "opacity-50 bg-gray-50" : "hover:bg-gray-50"
                  }`}
                >
                  <Checkbox
                    checked={isChecked}
                    disabled={isDisabled}
                    onChange={() =>
                      !isDisabled && handlePassengerToggle(passenger)
                    }
                    label=""
                    className={{
                      input: isDisabled
                        ? "cursor-not-allowed"
                        : "cursor-pointer",
                    }}
                  />
                  <div className="flex items-center gap-2 flex-1">
                    {getPassengerIcon(passenger.type)}
                    <span className="text-sm">{passenger.label}</span>
                    {passenger.age !== undefined && (
                      <span className="text-xs text-gray-500">
                        ({passenger.age}{" "}
                        {passenger.type === "baby" ? "mois" : "ans"})
                      </span>
                    )}
                  </div>
                  {!isEligible && selectedPrice && (
                    <span title={eligibility?.reason}>
                      <XCircle size={14} className="text-red-400" />
                    </span>
                  )}
                  {assignment && (
                    <span className="text-xs text-blue-600 ml-auto">
                      {assignment.price}€
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {!hideConfirmButton && (
        <div className="border-t mt-4 pt-4 flex justify-between items-center">
          <div className="text-sm">
            <span className="text-gray-500">Total :</span>{" "}
            <span className="font-semibold">{totalPrice}€</span>
          </div>
          <Button onClick={handleConfirm} type="button">
            Confirmer
          </Button>
        </div>
      )}
    </div>
  );
};
