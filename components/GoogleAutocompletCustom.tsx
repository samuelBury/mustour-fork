"use client";
import React, { useRef, useEffect } from "react";
import { twMerge } from "tailwind-merge";
import { AddressData } from "@/types/hosting";
import Input from "@/components/Form/Input";
interface GoogleAddressAutocompleteRefProps {
  onAddressSelected?: (address: AddressData) => void;
  className?: string;
  placeholder?: string;
  defaultValue?: string;
  searchMode?: "address" | "establishment" | "all";
  selectedCountry?: string;
  disabled?: boolean;
}

const GoogleAddressAutocompleteRef = ({
  onAddressSelected,
  className = "",
  placeholder = "Entrez une adresse",
  searchMode = "address",
  defaultValue = "",
  selectedCountry,
  disabled = false,
}: GoogleAddressAutocompleteRefProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const initAutocomplete = () => {
    if (disabled || !onAddressSelected) return;

    if (window.google && inputRef.current) {
      autocompleteRef.current = new window.google.maps.places.Autocomplete(
        inputRef.current,
        {
          ...(searchMode !== "all" && { types: [searchMode] }),
          fields: [
            "address_components",
            "geometry",
            "formatted_address",
            "name",
          ],
          ...(selectedCountry && {
            componentRestrictions: { country: selectedCountry },
          }),
        }
      );

      autocompleteRef.current.addListener("place_changed", () => {
        const place = autocompleteRef.current!.getPlace();
        if (!place?.address_components || !place.geometry?.location) return;

        let establishmentName = place.name || "";
        let postalCode = "";
        let city = "";
        let country = "";
        let streetNumber = "";
        let route = "";
        let region = "";

        place.address_components.forEach((component: any) => {
          if (component.types.includes("postal_code")) {
            postalCode = component.long_name;
          }
          if (
            component.types.includes("locality") ||
            component.types.includes("administrative_area_level_2")
          ) {
            city = component.long_name;
          }
          if (component.types.includes("country")) {
            country = component.long_name;
          }
          if (component.types.includes("administrative_area_level_1")) {
            region = component.long_name;
          }
          if (component.types.includes("street_number")) {
            streetNumber = component.long_name;
          }
          if (component.types.includes("route")) {
            route = component.long_name;
          }
        });

        const streetAddress = `${streetNumber} ${route}`.trim();
        const fullAddress = place.formatted_address || "";
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();

        onAddressSelected({
          fullAddress,
          streetAddress,
          postalCode,
          city,
          country,
          region,
          establishmentName,
          lat,
          lng,
        });
      });
    }
  };

  useEffect(() => {
    initAutocomplete();
  }, [selectedCountry, searchMode, onAddressSelected, disabled]);

  return (
    <Input
      ref={inputRef}
      type="text"
      defaultValue={defaultValue}
      className={twMerge("w-full p-2 outline-none", className)}
      placeholder={placeholder}
    />
  );
};

export default GoogleAddressAutocompleteRef;
