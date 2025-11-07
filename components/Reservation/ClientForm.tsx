"use client";

import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import RatingSimple from "@/components/Form/RatingSimple";
import PassengerPopover from "@/components/Form/PassengerPopover";
import Flag from "@/components/Flag";
import { ageByDate } from "@/utils/date";
import { nationalities } from "@/app/constants/country";
import {
  Control,
  UseFormRegister,
  FieldErrors,
  UseFormWatch,
  Controller,
  UseFormSetValue,
} from "react-hook-form";
import { ExtendedTemporaryClientData } from "@/types/reservation";
import { useClientSearch } from "@/hooks/useClientSearch";
import { useState, forwardRef } from "react";
import Image from "next/image";
import { Client } from "@prisma/client";
import Button from "@/components/Button";

interface SearchableInputProps {
  label: string;
  placeholder: string;
  error?: string;
  searchField: "firstName" | "lastName" | "email" | "phone";
  onSearch: (
    value: string,
    field: "firstName" | "lastName" | "email" | "phone"
  ) => void;
  searchResults: Client[];
  onSelectClient: (client: Client) => void;
  showResults: boolean;
  activeField: string | null;
  control: Control<ExtendedTemporaryClientData>;
  name: keyof ExtendedTemporaryClientData;
  type?: string;
  style?: React.CSSProperties;
}

const SearchableInput = forwardRef<HTMLInputElement, SearchableInputProps>(
  (
    {
      label,
      placeholder,
      error,
      searchField,
      onSearch,
      searchResults,
      onSelectClient,
      showResults,
      activeField,
      control,
      name,
      type = "text",
      style,
    },
    ref
  ) => {
    return (
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <div className="relative">
            <LabelBlock label={label} error={error}>
              <div className="flex items-center">
                <Input
                  type={type}
                  placeholder={placeholder}
                  style={style}
                  value={String(field.value || "")}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    onSearch(e.target.value, searchField);
                  }}
                  onBlur={field.onBlur}
                  name={field.name}
                  className="pr-10"
                  ref={ref}
                />
                <Button
                  variant="transparent"
                  type="button"
                  className="absolute right-2 cursor-pointer hover:opacity-70 transition-opacity"
                  onClick={() => {
                    if (field.value) onSearch(String(field.value), searchField);
                  }}
                >
                  <Image
                    src="/svgs/icons/search.svg"
                    alt="Search"
                    width={20}
                    height={20}
                  />
                </Button>
              </div>
            </LabelBlock>
            {showResults &&
              activeField === searchField &&
              searchResults.length > 0 && (
                <div
                  className="absolute z-50 left-0 right-0 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto"
                  style={{ top: "calc(100% + 4px)" }}
                >
                  {searchResults.map((client: Client) => (
                    <div
                      key={client.id}
                      className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectClient(client);
                      }}
                    >
                      <div className="font-semibold">
                        {client.lastName} {client.firstName}
                      </div>
                      <div className="text-sm text-gray-600">
                        {searchField === "email" && client.email}
                        {searchField === "phone" &&
                          (client.phone || "Pas de téléphone")}
                        {(searchField === "firstName" ||
                          searchField === "lastName") &&
                          client.email}
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </div>
        )}
      />
    );
  }
);

SearchableInput.displayName = "SearchableInput";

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
  adults?: number;
  childrens?: number;
  childrenAges?: number[];
  babies?: number;
  babiesAges?: number[];
  onAdultsChange?: (value: number) => void;
  onChildrenChange?: (value: number) => void;
  onChildAgeChange?: (index: number, age: number) => void;
  onBabiesChange?: (value: number) => void;
  onBabyAgeChange?: (index: number, age: number) => void;
}

const ClientForm = ({
  register,
  control,
  errors,
  watch,
  setValue,
  companies = [],
  visibleFields = {},
  adults = 1,
  childrens = 0,
  childrenAges = [],
  babies = 0,
  babiesAges = [],
  onAdultsChange = () => {},
  onChildrenChange = () => {},
  onChildAgeChange = () => {},
  onBabiesChange = () => {},
  onBabyAgeChange = () => {},
}: ClientFormProps) => {
  const birthDate = watch("birthDate");
  const nationality = watch("nationality");
  const age = birthDate ? ageByDate(birthDate) : null;
  const [showResults, setShowResults] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);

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

  const { searchResults, triggerSearch, selectClient } = useClientSearch({
    onClientSelect: (client: Client) => {
      const setOptions = {
        shouldValidate: true,
        shouldDirty: true,
        shouldTouch: true,
      };

      setValue("firstName", client.firstName || "", setOptions);
      setValue("lastName", client.lastName || "", setOptions);
      setValue("email", client.email || "", setOptions);
      setValue("phone", client.phone || "", setOptions);
      setValue("civility", client.civility || "", setOptions);
      setValue(
        "birthDate",
        client.birthDate
          ? new Date(client.birthDate).toISOString().split("T")[0]
          : "",
        setOptions
      );
      setValue("birthPlace", client.birthPlace || "", setOptions);
      setValue("nationality", client.nationality || "", setOptions);
      setValue("profession", client.profession || "", setOptions);
      setValue("info", client.info || "", setOptions);
      setValue("rating", client.rating || 0, setOptions);
      setValue("company", client.companyId || "", setOptions);

      setShowResults(false);
      setActiveField(null);
    },
  });

  const handleSearch = (
    value: string,
    field: "firstName" | "lastName" | "email" | "phone"
  ) => {
    if (value.length >= 2) {
      triggerSearch(value, field);
      setActiveField(field);
      setShowResults(true);
    } else {
      setShowResults(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Section principale : Nom, Prénom, Email sur la même ligne + Téléphone en dessous de Nom */}
      <div className="grid grid-cols-3 gap-4">
        {/* Colonne Nom + Téléphone */}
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

        {/* Colonne Prénom */}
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

        {/* Colonne Email */}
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

      {/* Section Passagers */}
      <div className="w-full">
        <PassengerPopover
          adults={adults}
          childrens={childrens}
          childrenAges={childrenAges}
          babies={babies}
          babiesAges={babiesAges}
          onAdultsChange={onAdultsChange}
          onChildrenChange={onChildrenChange}
          onChildAgeChange={onChildAgeChange}
          onBabiesChange={onBabiesChange}
          onBabyAgeChange={onBabyAgeChange}
          errors={{
            adults: errors.adults?.message,
            childrens: errors.childrens?.message,
            childrenAges: errors.childrenAges?.map((error) => error?.message),
            babies: errors.babies?.message,
          }}
        />
      </div>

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
