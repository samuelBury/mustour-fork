"use client";

import { useCallback } from "react";
import { Check } from "lucide-react";
import Image from "next/image";
import { Passenger } from "@/types/reservation";
import { ClientWithLinkedClients } from "@/hooks/useClientSearch";
import { ageByDate } from "@/utils/date";
import DeleteIcon from "@/components/icons/DeleteIcon";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";

type SearchField = "firstName" | "lastName" | "birthDate";

interface PassengerTableRowProps {
  passenger: Passenger;
  index: number;
  typeIndex: number;
  onUpdate: (index: number, updates: Partial<Passenger>) => void;
  onDelete: (index: number) => void;
  onSearch: (query: string, field: SearchField, rowIndex: number) => void;
  searchResults: ClientWithLinkedClients[];
  activeSearchField: SearchField | null;
  activeRowIndex: number | null;
  onSelectClient: (client: ClientWithLinkedClients, rowIndex: number) => void;
  primaryClientId?: string | null;
  onFocusChange: (rowIndex: number | null, field: SearchField | null) => void;
  focusedRowIndex: number | null;
  focusedField: SearchField | null;
  // Props pour la sélection (filtrage vols)
  isSelected?: boolean;
  onToggleSelection?: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  adult: "Adulte",
  child: "Enfant",
  baby: "Bébé",
};

const TYPE_ICONS: Record<string, string> = {
  adult: "/svgs/icons/adult.svg",
  child: "/svgs/icons/child.svg",
  baby: "/svgs/icons/baby.svg",
};

// Couleurs selon le type de passager
const getRowStyle = (
  passenger: Passenger,
  primaryClientId: string | null | undefined
): {
  bgColor: string;
  badgeStyle: { bg: string; text: string; label: string } | null;
} => {
  // Client principal
  if (passenger.linkedClientId === primaryClientId && primaryClientId) {
    return {
      bgColor: "bg-amber-50",
      badgeStyle: {
        bg: "bg-amber-200",
        text: "text-amber-800",
        label: "Principal",
      },
    };
  }
  // Client externe (explicitement isLinkedClient === false)
  if (passenger.linkedClientId && passenger.isLinkedClient === false) {
    return {
      bgColor: "bg-blue-50",
      badgeStyle: {
        bg: "bg-blue-200",
        text: "text-blue-800",
        label: "Externe",
      },
    };
  }
  // Client lié (linkedClientId existe et isLinkedClient !== false)
  if (passenger.linkedClientId) {
    return {
      bgColor: "bg-green-50",
      badgeStyle: {
        bg: "bg-green-200",
        text: "text-green-800",
        label: "Adjoint",
      },
    };
  }
  // Temporaire (pas de linkedClientId)
  return {
    bgColor: "bg-slate-50",
    badgeStyle: {
      bg: "bg-slate-300",
      text: "text-slate-700",
      label: "Temporaire",
    },
  };
};

const PassengerTableRow = ({
  passenger,
  index,
  typeIndex,
  onUpdate,
  onDelete,
  onSearch,
  searchResults,
  activeSearchField,
  activeRowIndex,
  onSelectClient,
  primaryClientId,
  onFocusChange,
  focusedRowIndex,
  focusedField,
  isSelected,
  onToggleSelection,
}: PassengerTableRowProps) => {
  // Le passager vient d'une fiche client = champs non éditables
  const isFromClient = Boolean(passenger.linkedClientId);

  // Calcul de l'âge
  const calculatedAge = passenger.birthDate
    ? ageByDate(passenger.birthDate)
    : null;

  // Style de la ligne selon le type
  const { bgColor, badgeStyle } = getRowStyle(passenger, primaryClientId);
  const passengerLabel = `${TYPE_LABELS[passenger.type]} ${typeIndex + 1}`;

  // Handlers directs sans useEffect
  const handleFirstNameChange = useCallback(
    (value: string) => {
      onUpdate(index, { firstName: value });
      if (value.length >= 2) {
        onSearch(value, "firstName", index);
      }
    },
    [index, onUpdate, onSearch]
  );

  const handleLastNameChange = useCallback(
    (value: string) => {
      onUpdate(index, { lastName: value });
      if (value.length >= 2) {
        onSearch(value, "lastName", index);
      }
    },
    [index, onUpdate, onSearch]
  );

  const handleBirthDateChange = useCallback(
    (value: string) => {
      const age = value ? ageByDate(value) : undefined;
      onUpdate(index, { birthDate: value, age });
    },
    [index, onUpdate]
  );

  const handleDepartureDateChange = useCallback(
    (value: string) => {
      onUpdate(index, { departureDate: value });
    },
    [index, onUpdate]
  );

  const handleReturnDateChange = useCallback(
    (value: string) => {
      onUpdate(index, { returnDate: value });
    },
    [index, onUpdate]
  );

  const handleSelectClient = useCallback(
    (client: ClientWithLinkedClients) => {
      onSelectClient(client, index);
      onFocusChange(null, null);
    },
    [onSelectClient, index, onFocusChange]
  );

  const handleFocus = useCallback(
    (field: SearchField) => {
      onFocusChange(index, field);
    },
    [index, onFocusChange]
  );

  const handleBlur = useCallback(() => {
    // Délai pour permettre le clic sur les résultats
    setTimeout(() => onFocusChange(null, null), 200);
  }, [onFocusChange]);

  const showSearchResults = (field: SearchField) => {
    return (
      activeRowIndex === index &&
      activeSearchField === field &&
      focusedRowIndex === index &&
      focusedField === field &&
      searchResults.length > 0
    );
  };

  return (
    <tr className={`border-b border-slate-300 ${bgColor}`}>
      {/* Checkbox column pour sélection (filtrage vols) */}
      <td className="px-2 py-2 text-center border border-slate-300">
        <input
          type="checkbox"
          checked={isSelected ?? false}
          onChange={onToggleSelection}
          className="w-4 h-4 cursor-pointer"
          title="Sélectionner pour filtrer les vols"
        />
      </td>

      {/* Passager column with flag and badge */}
      <td className="px-3 py-2 border border-slate-300">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Image
              src={TYPE_ICONS[passenger.type]}
              alt={TYPE_LABELS[passenger.type]}
              width={16}
              height={16}
            />
            <span className="text-sm font-medium text-slate-700">
              {passengerLabel}
            </span>
          </div>
          {badgeStyle && (
            <span
              className={`px-1.5 py-0.5 text-xs font-medium rounded ${badgeStyle.bg} ${badgeStyle.text}`}
            >
              {badgeStyle.label}
            </span>
          )}
        </div>
      </td>

      {/* Age column (read-only) */}
      <td className="px-3 py-2 text-center border border-slate-300">
        <span className="text-sm text-slate-600">
          {calculatedAge !== null ? calculatedAge : "-"}
        </span>
      </td>

      {/* Date de naissance column */}
      <td className="px-3 py-2 relative border border-slate-300">
        <Input
          type="date"
          value={passenger.birthDate || ""}
          onChange={(e) => handleBirthDateChange(e.target.value)}
          disabled={isFromClient}
          className={`px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 ${
            isFromClient ? "bg-gray-100 cursor-not-allowed" : "bg-white"
          }`}
        />
      </td>

      {/* Nom column (searchable) */}
      <td className="px-3 py-2 relative border border-slate-300">
        <Input
          type="text"
          value={passenger.lastName || ""}
          placeholder="Nom"
          onChange={(e) => handleLastNameChange(e.target.value)}
          onFocus={() => handleFocus("lastName")}
          onBlur={handleBlur}
          disabled={isFromClient}
          className={`px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 capitalize ${
            isFromClient ? "bg-gray-100 cursor-not-allowed" : "bg-white"
          }`}
        />
        {showSearchResults("lastName") && !isFromClient && (
          <SearchResultsDropdown
            results={searchResults}
            onSelect={handleSelectClient}
          />
        )}
      </td>

      {/* Prénom column (searchable) */}
      <td className="px-3 py-2 relative border border-slate-300">
        <Input
          type="text"
          value={passenger.firstName || ""}
          placeholder="Prénom"
          onChange={(e) => handleFirstNameChange(e.target.value)}
          onFocus={() => handleFocus("firstName")}
          onBlur={handleBlur}
          disabled={isFromClient}
          className={`px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 capitalize ${
            isFromClient ? "bg-gray-100 cursor-not-allowed" : "bg-white"
          }`}
        />
        {showSearchResults("firstName") && !isFromClient && (
          <SearchResultsDropdown
            results={searchResults}
            onSelect={handleSelectClient}
          />
        )}
      </td>

      {/* Departure Date column */}
      <td className="px-3 py-2 relative border border-slate-300">
        <Input
          type="date"
          value={passenger.departureDate || ""}
          onChange={(e) => handleDepartureDateChange(e.target.value)}
          className="px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
        />
      </td>

      {/* Return Date column */}
      <td className="px-3 py-2 relative border border-slate-300">
        <Input
          type="date"
          value={passenger.returnDate || ""}
          min={passenger.departureDate || ""}
          onChange={(e) => handleReturnDateChange(e.target.value)}
          className="px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
        />
      </td>

      {/* Delete column */}
      <td className="px-3 py-2 text-center border border-slate-300">
        <div className="flex items-center justify-center gap-1">
          {passenger.id && (
            <span title="Passager enregistré">
              <Check className="w-4 h-4 text-green-500" />
            </span>
          )}
          <Button
            variant="transparent"
            onClick={() => onDelete(index)}
            className="p-1 hover:bg-red-100 rounded transition-colors"
            title="Supprimer"
          >
            <DeleteIcon size="sm" />
          </Button>
        </div>
      </td>
    </tr>
  );
};

// Search results dropdown component
const SearchResultsDropdown = ({
  results,
  onSelect,
}: {
  results: ClientWithLinkedClients[];
  onSelect: (client: ClientWithLinkedClients) => void;
}) => {
  return (
    <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
      {results.map((client) => (
        <div
          key={client.id}
          className="px-3 py-2 hover:bg-slate-100 cursor-pointer"
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(client);
          }}
        >
          <div className="text-sm font-medium">
            {client.lastName} {client.firstName}
          </div>
          <div className="text-xs text-slate-500">
            {client.email || "Pas d'email"}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PassengerTableRow;
