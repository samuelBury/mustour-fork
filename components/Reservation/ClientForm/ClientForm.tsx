"use client";

import { useState, useCallback } from "react";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import RatingSimple from "@/components/Form/RatingSimple";
import Button from "@/components/Button";
import PassengerTable from "@/components/Reservation/PassengerTable/PassengerTable";
import SearchableInput, {
  SearchField,
} from "@/components/Form/SearchableInput";
import Flag from "@/components/Flag";
import { ageByDate } from "@/utils/date";
import { getPassengerTypeFromAge } from "@/utils/passenger";
import { nationalities } from "@/app/constants/country";
import {
  Control,
  UseFormRegister,
  FieldErrors,
  UseFormWatch,
  Controller,
  UseFormSetValue,
} from "react-hook-form";
import { ExtendedTemporaryClientData, Passenger } from "@/types/reservation";
import {
  useClientSearch,
  ClientWithLinkedClients,
} from "@/hooks/useClientSearch";
import { useLinkedClients } from "@/hooks/useLinkedClients";
import {
  ReservationSelections,
  PassengerInfo,
} from "@/types/reservation/passengerSelection";
import { useSeatSummary } from "@/hooks/useSeatSummary";
import { FlightSummary } from "./FlightSummary";
import ClientActionBar from "./ClientActionBar";

interface ClientFormProps {
  register: UseFormRegister<ExtendedTemporaryClientData>;
  control: Control<ExtendedTemporaryClientData>;
  errors: FieldErrors<ExtendedTemporaryClientData>;
  watch: UseFormWatch<ExtendedTemporaryClientData>;
  setValue: UseFormSetValue<ExtendedTemporaryClientData>;
  companies?: { label: string; value: string }[];
  visibleFields?: {
    civility?: boolean;
    firstName?: boolean;
    lastName?: boolean;
    email?: boolean;
    phone?: boolean;
    birthDate?: boolean;
    birthPlace?: boolean;
    nationality?: boolean;
    profession?: boolean;
    rating?: boolean;
    info?: boolean;
    company?: boolean;
  };
  passengers?: Passenger[];
  onPassengersChange?: (passengers: Passenger[]) => void;
  passengerSelections?: ReservationSelections;
  passengerInfoList?: PassengerInfo[];
  onClientSelect?: (clientId: string | null) => void;
  selectedClientId?: string | null;
  // Props pour la sélection de passagers (filtrage vols)
  selectedPassengerIndices?: number[];
  onPassengerSelectionChange?: (indices: number[]) => void;
}

const ClientForm = ({
  register,
  control,
  errors,
  watch,
  setValue,
  companies = [],
  visibleFields = {},
  passengers = [],
  onPassengersChange = () => {},
  passengerSelections,
  passengerInfoList = [],
  onClientSelect,
  selectedClientId = null,
  selectedPassengerIndices,
  onPassengerSelectionChange,
}: ClientFormProps) => {
  const birthDate = watch("birthDate");
  const nationality = watch("nationality");
  const age = birthDate ? ageByDate(birthDate) : null;
  const [showResults, setShowResults] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);

  // Fetch linked clients via SWR when a client is selected (for PassengerSelector dropdown)
  const { linkedClients } = useLinkedClients(selectedClientId);

  // Get form values for primary client data (to pass to PassengerSelector)
  const formFirstName = watch("firstName");
  const formLastName = watch("lastName");
  const formBirthDate = watch("birthDate");
  const formCivility = watch("civility");
  const formEmail = watch("email");
  const formPhone = watch("phone");

  const primaryClientData = selectedClientId
    ? {
        firstName: formFirstName || "",
        lastName: formLastName || "",
        birthDate: formBirthDate,
        civility: formCivility,
      }
    : null;

  // Valeurs par défaut pour les champs visibles
  const fields = {
    civility: visibleFields.civility ?? false,
    firstName: visibleFields.firstName ?? true,
    lastName: visibleFields.lastName ?? true,
    email: visibleFields.email ?? true,
    phone: visibleFields.phone ?? true,
    birthDate: visibleFields.birthDate ?? false,
    birthPlace: visibleFields.birthPlace ?? false,
    nationality: visibleFields.nationality ?? false,
    profession: visibleFields.profession ?? false,
    rating: visibleFields.rating ?? false,
    info: visibleFields.info ?? false,
    company: visibleFields.company ?? false,
  };

  const handleClientSelection = useCallback(
    (client: ClientWithLinkedClients) => {
      // Populate form fields from selected client
      const formData = {
        firstName: client.firstName || "",
        lastName: client.lastName || "",
        email: client.email || "",
        phone: client.phone || "",
        civility: client.civility || "",
        birthDate: client.birthDate
          ? new Date(client.birthDate).toISOString().split("T")[0]
          : "",
        birthPlace: client.birthPlace || "",
        nationality: client.nationality || "",
        profession: client.profession || "",
        info: client.info || "",
        rating: client.rating || 0,
        company: client.companyId || "",
      };

      const setOptions = {
        shouldValidate: true,
        shouldDirty: true,
        shouldTouch: true,
      };
      Object.entries(formData).forEach(([key, value]) => {
        setValue(key as keyof ExtendedTemporaryClientData, value, setOptions);
      });

      onClientSelect?.(client.id);

      const manualPassengers = passengers.filter((p) => !p.linkedClientId);
      const newPassengers: Passenger[] = [];

      const clientAge = client.birthDate
        ? ageByDate(client.birthDate)
        : undefined;
      newPassengers.push({
        type: getPassengerTypeFromAge(clientAge),
        age: clientAge,
        firstName: client.firstName || "",
        lastName: client.lastName || "",
        linkedClientId: client.id,
        isLinkedClient: true, // Client principal
      });

      client.paying_for?.forEach((linkedClient) => {
        const lc = linkedClient.client;
        const lcAge = lc.birthDate ? ageByDate(lc.birthDate) : undefined;
        newPassengers.push({
          type: getPassengerTypeFromAge(lcAge),
          age: lcAge,
          firstName: lc.firstName || "",
          lastName: lc.lastName || "",
          linkedClientId: lc.id,
          isLinkedClient: true, // Client lié
        });
      });

      onPassengersChange([...newPassengers, ...manualPassengers]);
      setShowResults(false);
      setActiveField(null);
    },
    [setValue, onClientSelect, passengers, onPassengersChange]
  );

  const { searchResults, triggerSearch, selectClient } = useClientSearch({
    onClientSelect: handleClientSelection,
  });

  const handleSearch = (value: string, field: SearchField) => {
    if (value.length >= 2) {
      triggerSearch(value, field);
      setActiveField(field);
      setShowResults(true);
    } else {
      setShowResults(false);
    }
  };

  // Calcul du récapitulatif des places via le hook dédié
  const seatSummaryData = useSeatSummary(
    passengerSelections,
    passengerInfoList
  );

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="grid grid-cols-3 gap-4">
        <div className="flex flex-col gap-4">
          {fields.lastName && (
            <SearchableInput
              label="Nom"
              placeholder="Nom"
              error={errors.lastName?.message}
              searchField="lastName"
              onSearch={handleSearch}
              searchResults={searchResults}
              onSelectClient={selectClient}
              showResults={showResults}
              activeField={activeField}
              control={control}
              name="lastName"
              style={{ textTransform: "capitalize" }}
            />
          )}
          {fields.phone && (
            <SearchableInput
              label="Téléphone"
              placeholder="+33 6 12 34 56 78"
              error={errors.phone?.message}
              searchField="phone"
              onSearch={handleSearch}
              searchResults={searchResults}
              onSelectClient={selectClient}
              showResults={showResults}
              activeField={activeField}
              control={control}
              name="phone"
              type="tel"
            />
          )}
        </div>
        <div className="flex flex-col gap-4">
          {fields.firstName && (
            <SearchableInput
              label="Prénom"
              placeholder="Prénom"
              error={errors.firstName?.message}
              searchField="firstName"
              onSearch={handleSearch}
              searchResults={searchResults}
              onSelectClient={selectClient}
              showResults={showResults}
              activeField={activeField}
              control={control}
              name="firstName"
              style={{ textTransform: "capitalize" }}
            />
          )}
          {fields.email && (
            <SearchableInput
              label="Email"
              placeholder="email@exemple.com"
              error={errors.email?.message}
              searchField="email"
              onSearch={handleSearch}
              searchResults={searchResults}
              onSelectClient={selectClient}
              showResults={showResults}
              activeField={activeField}
              control={control}
              name="email"
              type="email"
            />
          )}
        </div>
        <div className="col-span-3">
          <PassengerTable
            linkedClients={linkedClients}
            passengers={passengers.sort((a, b) => {
              // 1. Client principal (linkedClientId === selectedClientId)
              const aIsPrimary =
                a.linkedClientId === selectedClientId && selectedClientId;
              const bIsPrimary =
                b.linkedClientId === selectedClientId && selectedClientId;
              if (aIsPrimary && !bIsPrimary) return -1;
              if (!aIsPrimary && bIsPrimary) return 1;

              // 2. Clients liés (linkedClientId existe et isLinkedClient !== false)
              const aIsLinked =
                a.linkedClientId && a.isLinkedClient !== false && !aIsPrimary;
              const bIsLinked =
                b.linkedClientId && b.isLinkedClient !== false && !bIsPrimary;
              if (aIsLinked && !bIsLinked) return -1;
              if (!aIsLinked && bIsLinked) return 1;

              // 3. Clients externes (linkedClientId existe et isLinkedClient === false)
              const aIsExternal =
                a.linkedClientId && a.isLinkedClient === false;
              const bIsExternal =
                b.linkedClientId && b.isLinkedClient === false;
              if (aIsExternal && !bIsExternal) return -1;
              if (!aIsExternal && bIsExternal) return 1;

              // 4. Clients temporaires (pas de linkedClientId)
              return 0;
            })}
            onPassengersChange={onPassengersChange}
            primaryClientId={selectedClientId}
            primaryClientData={primaryClientData}
            selectedPassengerIndices={selectedPassengerIndices}
            onPassengerSelectionChange={onPassengerSelectionChange}
          />
        </div>
      </div>

      {/* Barre d'actions client */}
      <ClientActionBar email={formEmail} phone={formPhone} />

      {/* Section Récapitulatif des places */}
      <FlightSummary seatSummaryData={seatSummaryData} />

      {/* Autres champs en grille 3 colonnes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {/* Première colonne */}
        <div className="grid grid-cols-1 gap-6">
          {fields.civility && (
            <LabelBlock
              label="Civilité"
              error={errors.civility?.message}
              className={{ content: "bg-[#e4e4e4]" }}
            >
              <Controller
                name="civility"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value || "_empty"}
                    onChange={(e) => {
                      const val = e.target.value;
                      field.onChange(val === "_empty" ? "" : val);
                    }}
                    options={[
                      { label: "Sélectionner une civilité", value: "_empty" },
                      { label: "Monsieur", value: "Monsieur" },
                      { label: "Madame", value: "Madame" },
                    ]}
                  />
                )}
              />
            </LabelBlock>
          )}

          {fields.birthDate && (
            <LabelBlock label="Né le" error={errors.birthDate?.message}>
              <Input
                type="date"
                placeholder="Date de naissance"
                {...register("birthDate")}
              />
            </LabelBlock>
          )}

          {fields.nationality && (
            <LabelBlock
              label="Nationalité"
              error={errors.nationality?.message}
              className={{ content: "bg-[#e4e4e4]" }}
            >
              <div className="flex items-center gap-2">
                <Controller
                  name="nationality"
                  control={control}
                  render={({ field }) => (
                    <Select
                      onChange={(e) => {
                        const val = e.target.value;
                        field.onChange(val === "_empty" ? "" : val);
                      }}
                      className="max-w-fit"
                      value={field.value || "_empty"}
                      options={[
                        ...nationalities().map((nat) => ({
                          label: nat.label,
                          value: nat.value,
                        })),
                      ]}
                    />
                  )}
                />
                {nationality && <Flag country={nationality} />}
              </div>
            </LabelBlock>
          )}
        </div>

        {/* Deuxième colonne */}
        <div className="grid grid-cols-1 gap-6">
          {fields.rating && (
            <LabelBlock label="Note" error={errors.rating?.message}>
              <Controller
                name="rating"
                control={control}
                render={({ field }) => (
                  <RatingSimple
                    value={field.value || 0}
                    onChange={field.onChange}
                  />
                )}
              />
            </LabelBlock>
          )}

          {(fields.birthPlace || fields.birthDate) && (
            <div className="grid grid-cols-6 gap-4">
              {fields.birthPlace && (
                <div className="col-span-3">
                  <LabelBlock label="Né à" error={errors.birthPlace?.message}>
                    <Input
                      type="text"
                      placeholder="Paris"
                      className="text-left"
                      {...register("birthPlace")}
                    />
                  </LabelBlock>
                </div>
              )}
              {fields.birthDate && (
                <div className="col-span-3">
                  <LabelBlock
                    className={{
                      containerOuter: "max-w-none",
                    }}
                    label="Age"
                  >
                    <span className="text-black w-full font-bold">{age}</span>
                  </LabelBlock>
                </div>
              )}
            </div>
          )}

          {fields.profession && (
            <LabelBlock label="Profession" error={errors.profession?.message}>
              <Input
                type="text"
                placeholder="Profession"
                {...register("profession")}
              />
            </LabelBlock>
          )}
        </div>

        {/* Troisième colonne */}
        <div className="grid grid-cols-1 gap-6">
          {fields.info && (
            <div className="relative border border-gray-200 rounded flex flex-col h-full">
              <LabelBlock label="Informations" />
              <textarea
                {...register("info")}
                className="w-full bg-[#E4E4E4] min-h-[120px] min-w-[300px] lg:min-w-[400px] resize-none focus:outline-none flex-1 p-2"
              />
            </div>
          )}

          {fields.company && companies.length > 0 && (
            <LabelBlock
              label="Société"
              error={errors.company?.message}
              className={{
                label: "after:bg-[#d8d7c3] bg-[#d8d7c3] text-black",
              }}
            >
              <Controller
                name="company"
                control={control}
                render={({ field }) => (
                  <Select
                    onChange={(e) => {
                      const val = e.target.value;
                      field.onChange(val === "_empty" ? "" : val);
                    }}
                    value={field.value || "_empty"}
                    className="bg-white"
                    options={[
                      { label: "Sélectionner une société", value: "_empty" },
                      ...companies.map((c) => ({
                        label: c.label,
                        value: c.value,
                      })),
                    ]}
                  />
                )}
              />
            </LabelBlock>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientForm;
