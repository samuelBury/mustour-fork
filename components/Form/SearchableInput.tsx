"use client";

import { forwardRef } from "react";
import Image from "next/image";
import { Control, Controller } from "react-hook-form";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import { ExtendedTemporaryClientData } from "@/types/reservation";
import { ClientWithLinkedClients } from "@/hooks/useClientSearch";

export type SearchField = "firstName" | "lastName" | "email" | "phone";

export interface SearchableInputProps {
  label: string;
  placeholder: string;
  error?: string;
  searchField: SearchField;
  onSearch: (value: string, field: SearchField) => void;
  searchResults: ClientWithLinkedClients[];
  onSelectClient: (client: ClientWithLinkedClients) => void;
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
            <LabelBlock
              className={{
                containerOuter: "max-w-none",
              }}
              label={label}
              error={error}
            >
              <div className="flex w-full items-center">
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
                  {searchResults.map((client) => (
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
                          (client.phone || "Pas de telephone")}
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

export default SearchableInput;
