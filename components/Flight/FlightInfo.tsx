import React from "react";
import Image from "next/image";
import { Plane, Bus, Train } from "lucide-react";
import { BaggageSection } from "@/components/Flight/BaggageSection";
import {
  getTransportLabels,
  TransportType,
  TRANSPORT_FIELDS_VISIBILITY,
} from "@/types/transportConfig";

// Sous-composant pour la section des dates et lieux
const DateSection = ({
  date,
  country,
  city,
  location,
  terminal,
  align,
  label,
}) => (
  <div className={`text-${align}`}>
    <p className="font-bold text-white text-lg">
      {label} {date}
    </p>
    <p className="text-white text-base">
      {city}, {country}
    </p>
    <p className="font-bold text-white text-base">
      {location} {terminal ? `${terminal}` : ""}
    </p>
  </div>
);

// Sous-composant pour les détails du vol
const FlightDetails = ({
  transportCompany,
  transportNumber,
  time,
  terminal,
  isDeparture,
  labels,
  IconComponent,
  showTerminal = true,
}) => (
  <div className={`flex items-start "flex-row" space-x-6`}>
    <IconComponent className="w-8 h-8 text-white" />
    {/* Bloc COMPAGNIE */}
    <div className="text-white text-base text-center">
      <p className="font-bold">{labels.provider.toUpperCase()}</p>
      <p>{transportCompany}</p>
    </div>
    {/* Bloc NUMÉRO */}
    <div className="text-white text-base text-center">
      <p className="font-bold">{labels.number.toUpperCase()}</p>
      <p>{transportNumber}</p>
    </div>
    {/* Bloc DÉPART ou ARRIVÉE */}
    <div className="text-white text-base text-center">
      <p className="font-bold">{isDeparture ? "DÉPART" : "ARRIVÉE"}</p>
      <p>{time}</p>
    </div>
    {/* Bloc TERMINAL (conditionnel) */}
    {showTerminal && (
      <div className="text-white text-base text-center">
        <p className="font-bold">
          {labels.terminal?.toUpperCase() || "TERMINAL"}
        </p>
        <p>{terminal || "-"}</p>
      </div>
    )}
  </div>
);

// Composant principal
const FlightItinerary = ({
  // Type de transport
  transportType = "flight",

  // Informations de départ
  departureCountry,
  departureCity,
  departureLocation,
  departureTerminal,
  departureDate,
  departureTime,

  // Informations d'arrivée
  arrivalCountry,
  arrivalCity,
  arrivalLocation,
  arrivalTerminal,
  arrivalDate,
  arrivalTime,

  handLuggageCount,
  holdLuggageCount,

  // Informations générales
  transportNumber,
  transportCompany,
}: {
  transportType?: TransportType;
  departureCountry: string;
  departureCity: string;
  departureLocation: string;
  departureTerminal?: string;
  departureDate: string;
  departureTime: string;
  arrivalCountry: string;
  arrivalCity: string;
  arrivalLocation: string;
  arrivalTerminal?: string;
  arrivalDate: string;
  arrivalTime: string;
  transportNumber: string;
  transportCompany: string;
  handLuggageCount?: number;
  holdLuggageCount?: number;
}) => {
  // Configuration dynamique basée sur le type de transport
  const labels = getTransportLabels(transportType);
  const visibility = TRANSPORT_FIELDS_VISIBILITY[transportType];

  // Images de transport
  const transportImages = {
    flight: "/images/only-plane.png",
    autocar: "/images/autobus.jpg",
  };

  // Icônes de transport
  const TransportIcon = {
    flight: Plane,
    autocar: Bus,
    train: Train,
  }[transportType];

  return (
    <div className="bg-[#42779A] p-4 font-poppins">
      {/* Section supérieure : Dates, lieux et transport aligné */}
      <div className="flex items-center justify-around">
        <DateSection
          date={departureDate}
          country={departureCountry}
          city={departureCity}
          location={departureLocation}
          terminal={departureTerminal}
          align="center"
          label="DÉPART :"
        />
        <Image
          src={transportImages[transportType] || "/images/only-plane.png"}
          alt={transportType}
          width={300}
          height={300}
          className="mx-4"
        />
        <DateSection
          date={arrivalDate}
          country={arrivalCountry}
          city={arrivalCity}
          location={arrivalLocation}
          terminal={arrivalTerminal}
          align="center"
          label="ARRIVÉE :"
        />
      </div>

      <hr className="my-4 border-t border-white/40" />

      {/* Section inférieure : Détails du transport et bagages */}
      <div className="flex items-center justify-between mt-4">
        <FlightDetails
          transportCompany={transportCompany}
          transportNumber={transportNumber}
          time={departureTime}
          terminal={departureTerminal}
          isDeparture={true}
          labels={labels}
          IconComponent={TransportIcon}
          showTerminal={visibility.terminal}
        />
        {/* Bagages - seulement pour les vols */}
        {transportType === "flight" && (
          <BaggageSection
            handLuggageCount={handLuggageCount || 0}
            holdLuggageCount={holdLuggageCount || 0}
            classNames={{
              handLuggageIcon: "w-10 h-10",
              holdLuggageIcon: "w-10 h-10",
              handLuggageText: "text-white text-base",
              holdLuggageText: "text-white text-base",
            }}
          />
        )}
        <FlightDetails
          transportCompany={transportCompany}
          transportNumber={transportNumber}
          time={arrivalTime}
          terminal={arrivalTerminal}
          isDeparture={false}
          labels={labels}
          IconComponent={TransportIcon}
          showTerminal={visibility.terminal}
        />
      </div>
    </div>
  );
};

export default FlightItinerary;
