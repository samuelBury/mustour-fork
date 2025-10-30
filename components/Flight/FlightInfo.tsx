import React from "react";
import Image from "next/image";
import { Plane } from "lucide-react";
import { BaggageSection } from "@/components/Flight/BaggageSection";

// Sous-composant pour la section des dates et lieux
const DateSection = ({ date, country, city, airport, terminal, align }) => (
  <div className={`text-${align}`}>
    <p className="font-bold text-white text-lg">
      {align === "left" ? "DÉPART :" : "ARRIVÉE :"} {date}
    </p>
    <p className="text-white text-base">
      {city}, {country}
    </p>
    <p className="font-bold text-white text-base">
      {airport} {terminal ? `${terminal}` : ""}
    </p>
  </div>
);

// Sous-composant pour les détails du vol
const FlightDetails = ({
  airline,
  transportNumber,
  time,
  terminal,
  isDeparture,
}) => (
  <div className={`flex items-start "flex-row" space-x-6`}>
    <Plane className="w-8 h-8 text-white" />
    {/* Bloc COMPAGNIE */}
    <div className="text-white text-base text-center">
      <p className="font-bold">COMPAGNIE</p>
      <p>{airline}</p>
    </div>
    {/* Bloc FLIGHT */}
    <div className="text-white text-base text-center">
      <p className="font-bold">FLIGHT</p>
      <p>{transportNumber}</p>
    </div>
    {/* Bloc DÉPART ou ARRIVÉE */}
    <div className="text-white text-base text-center">
      <p className="font-bold">{isDeparture ? "DÉPART" : "ARRIVÉE"}</p>
      <p>{time}</p>
    </div>
    {/* Bloc TERMINAL */}
    <div className="text-white text-base text-center">
      <p className="font-bold">TERMINAL</p>
      <p>{terminal}</p>
    </div>
  </div>
);

// Composant principal
const FlightItinerary = ({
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
  airline,
}: {
  departureCountry: string;
  departureCity: string;
  departureLocation: string;
  departureTerminal: string;
  departureDate: string;
  departureTime: string;
  arrivalCountry: string;
  arrivalCity: string;
  arrivalLocation: string;
  arrivalTerminal: string;
  arrivalDate: string;
  arrivalTime: string;
  transportNumber: string;
  airline: string;
  handLuggageCount: number;
  holdLuggageCount: number;
}) => (
  <div className="bg-[#42779A] p-4 font-poppins">
    {/* Section supérieure : Dates, lieux et avion aligné */}
    <div className="flex items-center justify-around">
      <DateSection
        date={departureDate}
        country={departureCountry}
        city={departureCity}
        airport={departureLocation}
        terminal={departureTerminal}
        align="center"
      />
      <Image
        src="/images/only-plane.png"
        alt="airplane"
        width={300}
        height={300}
        className="mx-4 "
      />
      <DateSection
        date={arrivalDate}
        country={arrivalCountry}
        city={arrivalCity}
        airport={arrivalLocation}
        terminal={arrivalTerminal}
        align="center"
      />
    </div>

    <hr className="my-4 border-t border-white/40" />

    {/* Section inférieure : Détails du vol et bagages */}
    <div className="flex items-center justify-between mt-4">
      <FlightDetails
        airline={airline}
        transportNumber={transportNumber}
        time={departureTime}
        terminal={departureTerminal}
        isDeparture={true}
      />
      <BaggageSection
        handLuggageCount={handLuggageCount}
        holdLuggageCount={holdLuggageCount}
        classNames={{
          handLuggageIcon: "w-10 h-10",
          holdLuggageIcon: "w-10 h-10",
          handLuggageText: "text-white text-base",
          holdLuggageText: "text-white text-base",
        }}
      />
      <FlightDetails
        airline={airline}
        transportNumber={transportNumber}
        time={arrivalTime}
        terminal={arrivalTerminal}
        isDeparture={false}
      />
    </div>
  </div>
);

export default FlightItinerary;
