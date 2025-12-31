"use client";

import { useState, useCallback, useMemo } from "react";
import { Folder } from "lucide-react";
import { Passenger } from "@/types/reservation";
import {
  useClientSearch,
  ClientWithLinkedClients,
} from "@/hooks/useClientSearch";
import { ageByDate } from "@/utils/date";
import { getPassengerTypeFromAge } from "@/utils/passenger";
import { Client, PayerLink } from "@prisma/client";
import PassengerCounterDropdown from "./PassengerCounterDropdown";
import PassengerTableRow from "./PassengerTableRow";
import LinkedClientsModal from "./LinkedClientsModal";
import Input from "@/components/Form/Input";

type LinkedClientWithClient = PayerLink & { client: Client };
type PassengerType = "adult" | "child" | "baby";
type SearchField = "firstName" | "lastName" | "birthDate";

interface PrimaryClientData {
  firstName: string;
  lastName: string;
  birthDate?: string | null;
  civility?: string | null;
}

interface TypeMismatchError {
  index: number;
  passengerType: string;
  calculatedType: string;
}

interface PassengerTableProps {
  linkedClients: LinkedClientWithClient[];
  passengers: Passenger[];
  onPassengersChange: (passengers: Passenger[]) => void;
  primaryClientId?: string | null;
  primaryClientData?: PrimaryClientData | null;
  // Props pour la sélection de passagers (filtrage vols)
  selectedPassengerIndices?: number[];
  onPassengerSelectionChange?: (indices: number[]) => void;
}

const TYPE_LABELS: Record<string, string> = {
  adult: "Adulte",
  child: "Enfant",
  baby: "Bébé",
};

const PassengerTable = ({
  linkedClients,
  passengers,
  onPassengersChange,
  primaryClientId,
  primaryClientData,
  selectedPassengerIndices,
  onPassengerSelectionChange,
}: PassengerTableProps) => {
  // Search state
  const [activeSearchField, setActiveSearchField] =
    useState<SearchField | null>(null);
  const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);

  // Focus state (géré depuis les lignes)
  const [focusedRowIndex, setFocusedRowIndex] = useState<number | null>(null);
  const [focusedField, setFocusedField] = useState<SearchField | null>(null);

  // Modal state
  const [isLinkedModalOpen, setIsLinkedModalOpen] = useState(false);

  // Client search hook
  const { searchResults, triggerSearch } = useClientSearch({});

  // Calculer les erreurs de type pour tous les passagers
  const typeMismatchErrors = useMemo((): TypeMismatchError[] => {
    const errors: TypeMismatchError[] = [];
    passengers.forEach((passenger, index) => {
      if (passenger.birthDate) {
        const age = ageByDate(passenger.birthDate);
        const calculatedType = getPassengerTypeFromAge(age);
        if (calculatedType !== passenger.type) {
          errors.push({
            index,
            passengerType: TYPE_LABELS[passenger.type],
            calculatedType: TYPE_LABELS[calculatedType],
          });
        }
      }
    });
    return errors;
  }, [passengers]);

  // Calculate type indices for labels (e.g., "Adulte 1", "Adulte 2")
  const typeIndices = useMemo(() => {
    const indices: number[] = [];
    const counts: Record<PassengerType, number> = {
      adult: 0,
      child: 0,
      baby: 0,
    };

    passengers.forEach((p) => {
      indices.push(counts[p.type]);
      counts[p.type]++;
    });

    return indices;
  }, [passengers]);

  // Get IDs of already added passengers
  const addedClientIds = useMemo(
    () =>
      new Set(
        passengers
          .filter((p) => p.linkedClientId)
          .map((p) => p.linkedClientId as string)
      ),
    [passengers]
  );

  // Get IDs of clients linked to the principal (to exclude from search)
  const linkedClientIds = useMemo(
    () => new Set(linkedClients.map((lc) => lc.client.id)),
    [linkedClients]
  );

  // Filter search results (exclude already added AND linked clients)
  // Linked clients should be added via the folder button, not via search
  const filteredSearchResults = useMemo(() => {
    return searchResults.filter(
      (client: ClientWithLinkedClients) =>
        !addedClientIds.has(client.id) &&
        !linkedClientIds.has(client.id) &&
        client.id !== primaryClientId
    );
  }, [searchResults, addedClientIds, linkedClientIds, primaryClientId]);

  // Calculate common departure date (if all passengers have the same date)
  const commonDepartureDate = useMemo(() => {
    if (passengers.length === 0) return "";
    const dates = passengers.map((p) => p.departureDate).filter(Boolean);
    if (dates.length === 0 || dates.length !== passengers.length) return "";
    const firstDate = dates[0];
    return dates.every((d) => d === firstDate) ? (firstDate as string) : "";
  }, [passengers]);

  // Calculate common return date (if all passengers have the same date)
  const commonReturnDate = useMemo(() => {
    if (passengers.length === 0) return "";
    const dates = passengers.map((p) => p.returnDate).filter(Boolean);
    if (dates.length === 0 || dates.length !== passengers.length) return "";
    const firstDate = dates[0];
    return dates.every((d) => d === firstDate) ? (firstDate as string) : "";
  }, [passengers]);

  // Checkbox selection state (valeurs calculées, pas de state dérivé)
  const allSelected =
    passengers.length > 0 &&
    selectedPassengerIndices?.length === passengers.length;
  const someSelected =
    (selectedPassengerIndices?.length ?? 0) > 0 && !allSelected;

  // Handler pour "Tout sélectionner"
  const handleSelectAll = useCallback(() => {
    if (allSelected) {
      onPassengerSelectionChange?.([]);
    } else {
      onPassengerSelectionChange?.(passengers.map((_, i) => i));
    }
  }, [allSelected, passengers, onPassengerSelectionChange]);

  // Handler pour toggle un passager
  const handleTogglePassenger = useCallback(
    (index: number) => {
      const current = selectedPassengerIndices ?? [];
      const newSelection = current.includes(index)
        ? current.filter((i) => i !== index)
        : [...current, index];
      onPassengerSelectionChange?.(newSelection);
    },
    [selectedPassengerIndices, onPassengerSelectionChange]
  );

  // Handle focus change from rows
  const handleFocusChange = useCallback(
    (rowIndex: number | null, field: SearchField | null) => {
      setFocusedRowIndex(rowIndex);
      setFocusedField(field);
    },
    []
  );

  // Handle add passenger (from counter dropdown)
  const handleAddPassenger = useCallback(
    (type: PassengerType) => {
      const newPassenger: Passenger = { type };
      onPassengersChange([...passengers, newPassenger]);
    },
    [passengers, onPassengersChange]
  );

  // Handle remove last passenger of type (from counter dropdown)
  const handleRemoveLastPassenger = useCallback(
    (type: PassengerType) => {
      let lastIndex = -1;
      for (let i = passengers.length - 1; i >= 0; i--) {
        if (passengers[i].type === type) {
          lastIndex = i;
          break;
        }
      }
      if (lastIndex !== -1) {
        const updated = passengers.filter((_, i) => i !== lastIndex);
        onPassengersChange(updated);
      }
    },
    [passengers, onPassengersChange]
  );

  // Handle update passenger
  const handleUpdatePassenger = useCallback(
    (index: number, updates: Partial<Passenger>) => {
      const updated = [...passengers];
      updated[index] = { ...updated[index], ...updates };
      onPassengersChange(updated);
    },
    [passengers, onPassengersChange]
  );

  // Handle delete passenger
  const handleDeletePassenger = useCallback(
    (index: number) => {
      const updated = passengers.filter((_, i) => i !== index);
      onPassengersChange(updated);
    },
    [passengers, onPassengersChange]
  );

  // Handle search
  const handleSearch = useCallback(
    (query: string, field: SearchField, rowIndex: number) => {
      setActiveSearchField(field);
      setActiveRowIndex(rowIndex);
      const searchField = field === "birthDate" ? "firstName" : field;
      triggerSearch(query, searchField);
    },
    [triggerSearch]
  );

  // Handle select client from search results
  const handleSelectClient = useCallback(
    (client: ClientWithLinkedClients, rowIndex: number) => {
      const clientAge = client.birthDate
        ? ageByDate(client.birthDate)
        : undefined;

      const updatedPassenger: Passenger = {
        ...passengers[rowIndex],
        firstName: client.firstName || "",
        lastName: client.lastName || "",
        age: clientAge,
        birthDate: client.birthDate
          ? new Date(client.birthDate).toISOString().split("T")[0]
          : undefined,
        linkedClientId: client.id,
        isLinkedClient: false,
      };

      const updated = [...passengers];
      updated[rowIndex] = updatedPassenger;
      onPassengersChange(updated);

      setActiveSearchField(null);
      setActiveRowIndex(null);
    },
    [passengers, onPassengersChange]
  );

  // Handle global departure date change (sets date for all passengers)
  const handleGlobalDepartureDateChange = useCallback(
    (value: string) => {
      const updatedPassengers = passengers.map((p) => ({
        ...p,
        departureDate: value,
      }));
      onPassengersChange(updatedPassengers);
    },
    [passengers, onPassengersChange]
  );

  // Handle global return date change (sets date for all passengers)
  const handleGlobalReturnDateChange = useCallback(
    (value: string) => {
      const updatedPassengers = passengers.map((p) => ({
        ...p,
        returnDate: value,
      }));
      onPassengersChange(updatedPassengers);
    },
    [passengers, onPassengersChange]
  );

  // Handle add linked clients
  const handleAddLinkedClients = useCallback(
    (clientIds: string[]) => {
      const newPassengers: Passenger[] = [];

      const availableClients: Array<{
        id: string;
        firstName: string;
        lastName: string;
        birthDate: Date | string | null;
        civility: string | null;
        nationality: string | null;
      }> = [];

      const primaryClientInLinkedClients = linkedClients.some(
        (lc) => lc.client.id === primaryClientId
      );

      if (
        primaryClientId &&
        primaryClientData &&
        !addedClientIds.has(primaryClientId) &&
        !primaryClientInLinkedClients
      ) {
        availableClients.push({
          id: primaryClientId,
          firstName: primaryClientData.firstName,
          lastName: primaryClientData.lastName,
          birthDate: primaryClientData.birthDate || null,
          civility: primaryClientData.civility || null,
          nationality: null,
        });
      }

      linkedClients.forEach((lc) => {
        if (!addedClientIds.has(lc.client.id)) {
          availableClients.push({
            id: lc.client.id,
            firstName: lc.client.firstName,
            lastName: lc.client.lastName,
            birthDate: lc.client.birthDate,
            civility: lc.client.civility,
            nationality: lc.client.nationality,
          });
        }
      });

      clientIds.forEach((clientId) => {
        const client = availableClients.find((c) => c.id === clientId);
        if (client) {
          const age = client.birthDate
            ? ageByDate(client.birthDate)
            : undefined;
          const type = getPassengerTypeFromAge(age);

          newPassengers.push({
            type,
            age,
            firstName: client.firstName || "",
            lastName: client.lastName || "",
            birthDate: client.birthDate
              ? new Date(client.birthDate).toISOString().split("T")[0]
              : undefined,
            civility: client.civility as "Monsieur" | "Madame" | undefined,
            linkedClientId: client.id,
            isLinkedClient: true,
          });
        }
      });

      onPassengersChange([...passengers, ...newPassengers]);
    },
    [
      passengers,
      onPassengersChange,
      linkedClients,
      primaryClientId,
      primaryClientData,
      addedClientIds,
    ]
  );

  return (
    <div className="w-full">
      {/* Erreurs de type au-dessus du tableau */}
      {typeMismatchErrors.length > 0 && (
        <div className="mb-3 w-fit p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm font-medium text-red-800 mb-1">
            Attention - Incohérence de type:
          </p>
          {typeMismatchErrors.map((error) => (
            <p key={error.index} className="text-sm text-red-700">
              Passager {error.index + 1}: La date de naissance correspond à un{" "}
              <strong>{error.calculatedType}</strong>, mais le type sélectionné
              est <strong>{error.passengerType}</strong>
            </p>
          ))}
        </div>
      )}

      {/* Passengers table */}
      <div className="border border-slate-200 rounded-lg">
        <table className="w-fit border-collapse border border-slate-300">
          <thead className="bg-primary text-white">
            <tr>
              {/* Colonne checkbox pour sélection (filtrage vols) */}
              <th className="px-2 py-2 text-center w-10 border border-slate-300">
                <input
                  type="checkbox"
                  ref={(el) => {
                    // Ref callback pour indeterminate sans useEffect
                    if (el) el.indeterminate = someSelected;
                  }}
                  checked={allSelected}
                  onChange={handleSelectAll}
                  className="w-4 h-4 cursor-pointer"
                  title="Sélectionner tous les passagers pour filtrer les vols"
                />
              </th>
              <th className="px-3 py-2 text-left text-sm font-medium border border-slate-300">
                <div className="flex justify-between items-center">
                  Passager
                  <Folder
                    onClick={() => setIsLinkedModalOpen(true)}
                    className="w-4 h-4 cursor-pointer"
                  />
                  <PassengerCounterDropdown
                    passengers={passengers}
                    onAddPassenger={handleAddPassenger}
                    onRemoveLastPassenger={handleRemoveLastPassenger}
                  />
                </div>
              </th>
              <th className="px-3 py-2 text-center text-sm font-medium w-16 border border-slate-300">
                Age
              </th>
              <th className="px-3 py-2 text-left text-sm font-medium border border-slate-300">
                Date de naissance
              </th>
              <th className="px-3 py-2 text-left text-sm font-medium border border-slate-300">
                Nom
              </th>
              <th className="px-3 py-2 text-left text-sm font-medium border border-slate-300">
                Prénom
              </th>
              <th className="px-3 py-2 text-left text-sm font-medium border border-slate-300">
                <div className="flex flex-col gap-1">
                  <span>Date Aller</span>
                  <Input
                    type="date"
                    value={commonDepartureDate}
                    onChange={(e) =>
                      handleGlobalDepartureDateChange(e.target.value)
                    }
                    className="px-1 py-0.5 text-xs border border-slate-400 rounded bg-white text-slate-900"
                    title="Définir la date de départ pour tous les passagers"
                  />
                </div>
              </th>
              <th className="px-3 py-2 text-left text-sm font-medium border border-slate-300">
                <div className="flex flex-col gap-1">
                  <span>Date Retour</span>
                  <Input
                    type="date"
                    value={commonReturnDate}
                    max={commonDepartureDate}
                    onChange={(e) =>
                      handleGlobalReturnDateChange(e.target.value)
                    }
                    className="px-1 py-0.5 text-xs border border-slate-400 rounded bg-white text-slate-900"
                    title="Définir la date de retour pour tous les passagers"
                  />
                </div>
              </th>
              <th className="px-3 py-2 text-center text-sm font-medium w-20 border border-slate-300">
                Supprimer
              </th>
            </tr>
          </thead>
          <tbody className="bg-[#FFFDD0]">
            {passengers.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-8 text-center text-slate-500 border border-slate-300"
                >
                  Aucun passager. Utilisez le bouton + pour ajouter des
                  passagers.
                </td>
              </tr>
            ) : (
              passengers.map((passenger, index) => {
                return (
                  <PassengerTableRow
                    key={
                      passenger.linkedClientId
                        ? passenger.linkedClientId
                        : `passenger-${index}`
                    }
                    passenger={passenger}
                    index={index}
                    typeIndex={typeIndices[index]}
                    onUpdate={handleUpdatePassenger}
                    onDelete={handleDeletePassenger}
                    onSearch={handleSearch}
                    searchResults={filteredSearchResults}
                    activeSearchField={activeSearchField}
                    activeRowIndex={activeRowIndex}
                    onSelectClient={handleSelectClient}
                    primaryClientId={primaryClientId}
                    onFocusChange={handleFocusChange}
                    focusedRowIndex={focusedRowIndex}
                    focusedField={focusedField}
                    isSelected={selectedPassengerIndices?.includes(index)}
                    onToggleSelection={() => handleTogglePassenger(index)}
                  />
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Linked clients modal */}
      <LinkedClientsModal
        isOpen={isLinkedModalOpen}
        onClose={() => setIsLinkedModalOpen(false)}
        linkedClients={linkedClients}
        addedClientIds={addedClientIds}
        primaryClientId={primaryClientId}
        primaryClientData={primaryClientData}
        onAddClients={handleAddLinkedClients}
      />
    </div>
  );
};

export default PassengerTable;
