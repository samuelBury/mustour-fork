"use client";

import { useState, useRef, useCallback, useMemo } from "react";
import { Users, ChevronDown } from "lucide-react";
import { useClickOutside } from "@/hooks/useClickOutside";
import { Passenger } from "@/types/reservation";
import { ageByDate } from "@/utils/date";
import { getPassengerTypeFromAge } from "@/utils/passenger";
import { Client, PayerLink } from "@prisma/client";
import Checkbox from "@/components/Form/Checkbox";
import DeleteIcon from "@/components/icons/DeleteIcon";
import NewFolderIcon from "@/components/icons/NewFolderIcon";

type LinkedClientWithClient = PayerLink & { client: Client };

interface PrimaryClientData {
  firstName: string;
  lastName: string;
  birthDate?: string | null;
  civility?: string | null;
}

interface PassengerSelectorProps {
  linkedClients: LinkedClientWithClient[];
  passengers: Passenger[];
  onPassengersChange: (passengers: Passenger[]) => void;
  primaryClientId?: string | null;
  primaryClientData?: PrimaryClientData | null;
}

type AvailableClient = {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: Date | string | null;
  civility: string | null;
  isPrimaryClient: boolean;
};

const getPassengerTypeLabel = (type: "adult" | "child" | "baby"): string => {
  switch (type) {
    case "adult":
      return "adulte";
    case "child":
      return "enfant";
    case "baby":
      return "bebe";
  }
};

const PassengerSelector = ({
  linkedClients,
  passengers,
  onPassengersChange,
  primaryClientId,
  primaryClientData,
}: PassengerSelectorProps) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isAddingClients, setIsAddingClients] = useState(false);
  const [selectedClientIds, setSelectedClientIds] = useState<Set<string>>(
    new Set()
  );
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(
    dropdownRef,
    () => {
      setIsDropdownOpen(false);
      setIsAddingClients(false);
      setSelectedClientIds(new Set());
    },
    isDropdownOpen
  );

  // Get IDs of linked clients already added as passengers
  const addedLinkedClientIds = useMemo(
    () =>
      new Set(
        passengers
          .filter((p) => p.linkedClientId)
          .map((p) => p.linkedClientId as string)
      ),
    [passengers]
  );

  // Check if primary client is in passengers
  const primaryClientInPassengers = primaryClientId
    ? addedLinkedClientIds.has(primaryClientId)
    : false;

  // Check if primary client is in linkedClients (to avoid duplicates)
  const primaryClientInLinkedClients = primaryClientId
    ? linkedClients.some((lc) => lc.client.id === primaryClientId)
    : false;

  const availableClients = useMemo(() => {
    const clients: AvailableClient[] = [];

    if (
      primaryClientId &&
      primaryClientData &&
      !primaryClientInPassengers &&
      !primaryClientInLinkedClients
    ) {
      clients.push({
        id: primaryClientId,
        firstName: primaryClientData.firstName,
        lastName: primaryClientData.lastName,
        birthDate: primaryClientData.birthDate || null,
        civility: primaryClientData.civility || null,
        isPrimaryClient: true,
      });
    }

    linkedClients
      .filter((lc) => !addedLinkedClientIds.has(lc.client.id))
      .forEach((lc) => {
        clients.push({
          id: lc.client.id,
          firstName: lc.client.firstName,
          lastName: lc.client.lastName,
          birthDate: lc.client.birthDate,
          civility: lc.client.civility,
          isPrimaryClient: lc.client.id === primaryClientId,
        });
      });

    return clients;
  }, [
    primaryClientId,
    primaryClientData,
    primaryClientInPassengers,
    primaryClientInLinkedClients,
    linkedClients,
    addedLinkedClientIds,
  ]);

  const handleToggleClient = useCallback((clientId: string) => {
    setSelectedClientIds((prev) => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  }, []);

  const handleAddSelected = useCallback(() => {
    const newPassengers: Passenger[] = [];

    selectedClientIds.forEach((clientId) => {
      const client = availableClients.find((c) => c.id === clientId);
      if (client) {
        const age = client.birthDate ? ageByDate(client.birthDate) : undefined;
        const type = getPassengerTypeFromAge(age);

        newPassengers.push({
          type,
          age: type !== "adult" ? age : undefined,
          firstName: client.firstName,
          lastName: client.lastName,
          civility: client.civility as "Monsieur" | "Madame" | undefined,
          linkedClientId: client.id,
        });
      }
    });

    onPassengersChange([...passengers, ...newPassengers]);
    setSelectedClientIds(new Set());
    setIsAddingClients(false);
  }, [selectedClientIds, availableClients, passengers, onPassengersChange]);

  const handleRemovePassenger = useCallback(
    (index: number) => {
      const updated = passengers.filter((_, i) => i !== index);
      onPassengersChange(updated);
    },
    [passengers, onPassengersChange]
  );

  const getPassengerLabel = (passenger: Passenger): string => {
    if (passenger.firstName && passenger.lastName) {
      const age = passenger.age !== undefined ? ` (${passenger.age} ans)` : "";
      const typeLabel =
        passenger.type !== "adult"
          ? ` - ${getPassengerTypeLabel(passenger.type)}`
          : "";
      return `${passenger.firstName} ${passenger.lastName}${age}${typeLabel}`;
    }
    return "Passager";
  };

  const hasPassengers = passengers.length > 0;
  const hasAvailableClients = availableClients.length > 0;

  return (
    <div className="relative h-fit" ref={dropdownRef}>
      {/* Main dropdown header */}
      <div className="flex items-center justify-between px-4 py-2 border border-slate-300 rounded-md bg-white">
        <button
          type="button"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center gap-2 flex-1 hover:bg-slate-50 -m-2 p-2 rounded-l-md transition-colors"
        >
          <Users className="w-4 h-4 text-slate-600" />
          <span className="text-sm font-medium text-slate-700">
            Passagers ({passengers.length})
          </span>
        </button>
        <div className="flex items-center gap-2">
          {/* Add from linked clients button */}
          <button
            type="button"
            onClick={() => {
              setIsDropdownOpen(true);
              setIsAddingClients(true);
            }}
            className="p-1 hover:bg-slate-100 rounded transition-colors"
            title="Ajouter depuis clients lies"
          >
            <NewFolderIcon size="sm" />
          </button>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="p-1 hover:bg-slate-50 rounded transition-colors"
          >
            <ChevronDown
              className={`w-4 h-4 text-slate-600 transition-transform ${
                isDropdownOpen ? "transform rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Dropdown content */}
      {isDropdownOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50">
          {isAddingClients ? (
            // Adding linked clients view
            <>
              <div className="p-3 border-b border-slate-100">
                <span className="text-sm font-medium text-slate-700">
                  Ajouter depuis clients lies
                </span>
              </div>
              <div className="max-h-60 overflow-y-auto p-2">
                {hasAvailableClients ? (
                  availableClients.map((client) => {
                    const age = client.birthDate
                      ? ageByDate(client.birthDate)
                      : null;
                    const label = `${client.firstName} ${client.lastName}${
                      age !== null ? ` (${age} ans)` : ""
                    }${client.isPrimaryClient ? " - Principal" : ""}`;

                    return (
                      <div
                        key={client.id}
                        className="px-2 py-1.5 hover:bg-slate-50 rounded"
                      >
                        <Checkbox
                          label={label}
                          checked={selectedClientIds.has(client.id)}
                          onChange={() => handleToggleClient(client.id)}
                        />
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-slate-500 p-2 text-center">
                    {linkedClients.length === 0 && !primaryClientId
                      ? "Aucun client lie"
                      : "Tous les clients ont ete ajoutes"}
                  </p>
                )}
              </div>
              <div className="p-3 border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingClients(false);
                    setSelectedClientIds(new Set());
                  }}
                  className="flex-1 py-2 px-4 text-sm font-medium text-slate-600 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                >
                  Retour
                </button>
                {selectedClientIds.size > 0 && (
                  <button
                    type="button"
                    onClick={handleAddSelected}
                    className="flex-1 py-2 px-4 bg-teal-600 text-white text-sm font-medium rounded-md hover:bg-teal-700 transition-colors"
                  >
                    Ajouter ({selectedClientIds.size})
                  </button>
                )}
              </div>
            </>
          ) : (
            // Passenger list view
            <>
              {hasPassengers ? (
                <div className="max-h-60 overflow-y-auto">
                  {passengers.map((passenger, index) => (
                    <div
                      key={passenger.linkedClientId ?? `passenger-${index}`}
                      className="flex items-center justify-between px-4 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                    >
                      <span className="text-sm text-slate-700 flex items-center gap-2">
                        {getPassengerLabel(passenger)}
                        {passenger.linkedClientId === primaryClientId && (
                          <span className="px-1.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 rounded">
                            Principal
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemovePassenger(index);
                        }}
                        className="p-1 hover:bg-red-50 rounded transition-colors"
                        title="Supprimer"
                      >
                        <DeleteIcon size="sm" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center">
                  <p className="text-sm text-slate-500">Aucun passager</p>
                </div>
              )}
              {hasAvailableClients && (
                <div className="p-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddingClients(true)}
                    className="w-full flex items-center justify-center gap-2 py-2 px-4 text-sm font-medium text-teal-600 hover:bg-teal-50 rounded-md transition-colors"
                  >
                    <NewFolderIcon size="sm" />
                    Ajouter depuis clients lies
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default PassengerSelector;
