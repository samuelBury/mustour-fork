"use client";

import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import RatingSimple from "@/components/Form/RatingSimple";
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
                  value={field.value || ""}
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
}

const ClientForm = ({
  register,
  control,
  errors,
  watch,
  setValue,
  companies = [],
}: ClientFormProps) => {
  const birthDate = watch("birthDate");
  const nationality = watch("nationality");
  const age = birthDate ? ageByDate(birthDate) : null;
  const [showResults, setShowResults] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);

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
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
      {/* Première colonne */}
      <div className="grid grid-cols-1 gap-6">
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

        <LabelBlock label="Né le" error={errors.birthDate?.message}>
          <Input
            type="date"
            placeholder="Date de naissance"
            {...register("birthDate")}
          />
        </LabelBlock>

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
      </div>

      {/* Deuxième colonne */}
      <div className="grid grid-cols-1 gap-6">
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

        <div className="grid grid-cols-6 gap-4">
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
        </div>

        <LabelBlock label="Profession" error={errors.profession?.message}>
          <Input
            type="text"
            placeholder="Profession"
            {...register("profession")}
          />
        </LabelBlock>
      </div>

      {/* Troisième colonne */}
      <div className="grid grid-cols-1 gap-6">
        <div className="relative border border-gray-200 rounded flex flex-col h-full">
          <LabelBlock label="Informations" />
          <textarea
            {...register("info")}
            className="w-full bg-[#E4E4E4] min-h-[120px] min-w-[300px] lg:min-w-[400px] resize-none focus:outline-none flex-1 p-2"
          />
        </div>

        {companies.length > 0 && (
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
    </div>
  );
};

export default ClientForm;
