"use client";
import React, { useRef, useEffect, useState, useCallback } from "react";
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
  const [isGoogleReady, setIsGoogleReady] = useState(false);

  // Vérifier si Google Maps Places est prêt
  useEffect(() => {
    const checkGoogleMaps = () => {
      if (
        window.google &&
        window.google.maps &&
        window.google.maps.places?.Autocomplete
      ) {
        setIsGoogleReady(true);
        return true;
      }
      return false;
    };

    if (checkGoogleMaps()) return;

    const interval = setInterval(() => {
      if (checkGoogleMaps()) {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const initAutocomplete = useCallback(() => {
    if (disabled || !onAddressSelected || !isGoogleReady || !inputRef.current) return;

    // Cleanup avant de recréer
    if (autocompleteRef.current) {
      google.maps.event.clearInstanceListeners(autocompleteRef.current);
      autocompleteRef.current = null;
    }

    try {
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

        place.address_components.forEach((component: { types: string[]; long_name: string }) => {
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
    } catch (error) {
      console.error("Erreur lors de l'initialisation de l'autocomplete:", error);
    }
  }, [disabled, onAddressSelected, isGoogleReady, searchMode, selectedCountry]);

  useEffect(() => {
    if (!isGoogleReady) return;

    initAutocomplete();

    return () => {
      if (autocompleteRef.current) {
        google.maps.event.clearInstanceListeners(autocompleteRef.current);
        autocompleteRef.current = null;
      }
    };
  }, [isGoogleReady, initAutocomplete]);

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
