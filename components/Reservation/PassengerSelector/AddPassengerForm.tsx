"use client";

import { useState, useCallback } from "react";
import Input from "@/components/Form/Input";
import { ageByDate } from "@/utils/date";
import { ClientWithLinkedClients } from "@/hooks/useClientSearch";

interface TempPassengerData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
}

interface AddPassengerFormProps {
  onAddFromSearch: (client: ClientWithLinkedClients) => void;
  onAddTemporary: (data: { firstName: string; lastName: string; birthDate?: string }) => void;
  onCancel: () => void;
  filteredSearchResults: ClientWithLinkedClients[];
  triggerSearch: (value: string, field: "firstName" | "lastName" | "email" | "phone") => void;
  isLoading: boolean;
}

const AddPassengerForm = ({
  onAddFromSearch,
  onAddTemporary,
  onCancel,
  filteredSearchResults,
  triggerSearch,
  isLoading,
}: AddPassengerFormProps) => {
  const [activeSearchField, setActiveSearchField] = useState<string | null>(null);
  const [tempPassengerData, setTempPassengerData] = useState<TempPassengerData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    birthDate: "",
  });

  const handleFieldSearch = useCallback(
    (field: "firstName" | "lastName" | "email" | "phone", value: string) => {
      setTempPassengerData((prev) => ({ ...prev, [field]: value }));
      if (value.length >= 2) {
        triggerSearch(value, field);
        setActiveSearchField(field);
      } else {
        setActiveSearchField(null);
      }
    },
    [triggerSearch]
  );

  const handleSelectClient = useCallback(
    (client: ClientWithLinkedClients) => {
      onAddFromSearch(client);
      setTempPassengerData({ firstName: "", lastName: "", email: "", phone: "", birthDate: "" });
      setActiveSearchField(null);
    },
    [onAddFromSearch]
  );

  const handleAddTemporary = useCallback(() => {
    const { firstName, lastName, birthDate } = tempPassengerData;
    if (!firstName.trim() || !lastName.trim()) return;

    onAddTemporary({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate: birthDate || undefined,
    });
    setTempPassengerData({ firstName: "", lastName: "", email: "", phone: "", birthDate: "" });
    setActiveSearchField(null);
  }, [tempPassengerData, onAddTemporary]);

  const handleCancel = useCallback(() => {
    setTempPassengerData({ firstName: "", lastName: "", email: "", phone: "", birthDate: "" });
    setActiveSearchField(null);
    onCancel();
  }, [onCancel]);

  const canAddTemporary = tempPassengerData.firstName.trim() && tempPassengerData.lastName.trim();

  const renderSearchDropdown = (field: string, displayField: "email" | "phone" = "email") => {
    if (activeSearchField !== field || filteredSearchResults.length === 0) return null;

    return (
      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded-md shadow-lg z-10 max-h-40 overflow-y-auto">
        {filteredSearchResults.map((client) => (
          <div
            key={client.id}
            className="px-3 py-2 hover:bg-slate-100 cursor-pointer text-sm border-b border-slate-100 last:border-b-0"
            onMouseDown={(e) => {
              e.preventDefault();
              handleSelectClient(client);
            }}
          >
            <span className="font-medium text-slate-800">
              {client.lastName} {client.firstName}
            </span>
            <span className="text-xs text-slate-500 ml-2">
              {client[displayField] || ""}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg m-2">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200">
        <span className="text-sm font-semibold text-slate-800">
          Ajouter un passager
        </span>
        <p className="text-xs text-slate-500 mt-0.5">
          Recherchez un client existant ou créez un passager temporaire
        </p>
      </div>

      {/* Form fields */}
      <div className="p-4 space-y-3">
        {/* Nom et Prénom */}
        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Nom <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              placeholder="Nom"
              value={tempPassengerData.lastName}
              onChange={(e) => handleFieldSearch("lastName", e.target.value)}
              onFocus={() => tempPassengerData.lastName.length >= 2 && setActiveSearchField("lastName")}
              onBlur={() => setTimeout(() => setActiveSearchField(null), 200)}
              className="text-sm"
            />
            {renderSearchDropdown("lastName", "email")}
          </div>
          <div className="relative">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Prénom <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              placeholder="Prénom"
              value={tempPassengerData.firstName}
              onChange={(e) => handleFieldSearch("firstName", e.target.value)}
              onFocus={() => tempPassengerData.firstName.length >= 2 && setActiveSearchField("firstName")}
              onBlur={() => setTimeout(() => setActiveSearchField(null), 200)}
              className="text-sm"
            />
            {renderSearchDropdown("firstName", "email")}
          </div>
        </div>

        {/* Email et Téléphone */}
        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Email
            </label>
            <Input
              type="email"
              placeholder="email@exemple.com"
              value={tempPassengerData.email}
              onChange={(e) => handleFieldSearch("email", e.target.value)}
              onFocus={() => tempPassengerData.email.length >= 2 && setActiveSearchField("email")}
              onBlur={() => setTimeout(() => setActiveSearchField(null), 200)}
              className="text-sm"
            />
            {renderSearchDropdown("email", "email")}
          </div>
          <div className="relative">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Téléphone
            </label>
            <Input
              type="tel"
              placeholder="+33 6 12 34 56 78"
              value={tempPassengerData.phone}
              onChange={(e) => handleFieldSearch("phone", e.target.value)}
              onFocus={() => tempPassengerData.phone.length >= 2 && setActiveSearchField("phone")}
              onBlur={() => setTimeout(() => setActiveSearchField(null), 200)}
              className="text-sm"
            />
            {renderSearchDropdown("phone", "phone")}
          </div>
        </div>

        {/* Date de naissance */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Date de naissance
          </label>
          <Input
            type="date"
            value={tempPassengerData.birthDate}
            onChange={(e) => setTempPassengerData((prev) => ({ ...prev, birthDate: e.target.value }))}
            className="text-sm"
          />
          {tempPassengerData.birthDate && (
            <span className="text-xs text-slate-500 mt-1 block">
              Âge: {ageByDate(tempPassengerData.birthDate)} ans
            </span>
          )}
        </div>

        {isLoading && (
          <p className="text-xs text-slate-500 text-center py-1">Recherche en cours...</p>
        )}
      </div>

      {/* Footer with buttons */}
      <div className="px-4 py-3 border-t border-slate-200 flex gap-2 bg-white rounded-b-lg">
        <button
          type="button"
          onClick={handleCancel}
          className="flex-1 py-2 px-4 text-sm font-medium text-slate-600 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          Retour
        </button>
        {canAddTemporary && (
          <button
            type="button"
            onClick={handleAddTemporary}
            className="flex-1 py-2 px-4 bg-teal-600 text-white text-sm font-medium rounded-md hover:bg-teal-700 transition-colors"
          >
            Ajouter temporaire
          </button>
        )}
      </div>
    </div>
  );
};

export default AddPassengerForm;
