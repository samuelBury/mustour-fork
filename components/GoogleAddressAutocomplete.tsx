"use client";

import React, { forwardRef } from "react";
import Autocomplete from "react-google-autocomplete";
import { twMerge } from "tailwind-merge";

export interface AddressData {
  fullAddress: string;
  streetAddress: string;
  postalCode: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
}

interface GoogleAddressAutocompleteProps
  extends React.ComponentProps<typeof Autocomplete> {
  onAddressSelected: (address: AddressData) => void;
  className?: string;
  placeholder?: string;
  defaultValue?: string;
}

const GoogleAddressAutocomplete = forwardRef<
  HTMLInputElement,
  GoogleAddressAutocompleteProps
>(
  (
    {
      onAddressSelected,
      className = "",
      placeholder = "Entrez une adresse",
      defaultValue = "",
      ...props
    },
    ref
  ) => {
    const handlePlaceSelected = (place: google.maps.places.PlaceResult) => {
      if (!place?.address_components || !place.geometry?.location) return;

      let postalCode = "";
      let city = "";
      let country = "";
      let streetNumber = "";
      let route = "";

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
        lat,
        lng,
      });
    };

    return (
      <Autocomplete
        ref={ref}
        onPlaceSelected={handlePlaceSelected}
        options={{
          types: ["address"],
          fields: ["address_components", "geometry", "formatted_address"],
        }}
        defaultValue={defaultValue}
        className={twMerge("w-full p-2 outline-none", className)}
        placeholder={placeholder}
        {...props}
      />
    );
  }
);

GoogleAddressAutocomplete.displayName = "GoogleAddressAutocomplete";

export default GoogleAddressAutocomplete;
