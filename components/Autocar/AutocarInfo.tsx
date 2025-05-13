import React from "react";
import Image from "next/image";
import { Plane, Briefcase, Luggage } from "lucide-react";

// Sous-composant pour la section des dates et lieux
const DateSection = ({ date, country, city, station, align }) => (
  <div className={`text-${align}`}>
    <p className="font-bold text-white text-lg">
      {align === "left" ? "DÉPART :" : "ARRIVÉE :"} {date}
    </p>
    <p className="text-white text-base">
      {city}, {country}
    </p>
    <p className="font-bold text-white text-base">{station}</p>
  </div>
);

const AutocarDetails = ({
  company,
  autocarNumber,
  time,
  station,
  isDeparture,
}) => (
  <div className={`flex items-start "flex-row" space-x-6`}>
    <Plane className="w-8 h-8 text-white" />
    {/* Bloc COMPAGNIE */}
    <div className="text-white text-base text-center">
      <p className="font-bold">COMPAGNIE</p>
      <p>{company}</p>
    </div>
    {/* Bloc Autocar */}
    <div className="text-white text-base text-center">
      <p className="font-bold">Autocar</p>
      <p>{autocarNumber}</p>
    </div>
    {/* Bloc DÉPART ou ARRIVÉE */}
    <div className="text-white text-base text-center">
      <p className="font-bold">{isDeparture ? "DÉPART" : "ARRIVÉE"}</p>
      <p>{time}</p>
    </div>
    {/* Bloc TERMINAL */}
    <div className="text-white text-base text-center">
      <p className="font-bold">TERMINAL</p>
      <p>{station}</p>
    </div>
  </div>
);

// Sous-composant pour la section des bagages
const BaggageSection = ({ handLuggageCount, holdLuggageCount }) => (
  <div className="flex gap-4 items-center">
    <div className="flex flex-col items-center">
      <Briefcase className="w-6 h-6 text-white" />
      <p className="text-white text-base">{handLuggageCount} kg</p>
    </div>
    <div className="flex flex-col items-center">
      <Luggage className="w-6 h-6 text-white" />
      <p className="text-white text-base">{holdLuggageCount} kg</p>
    </div>
  </div>
);

// Composant principal
const AutocarItinerary = ({
  // Informations de départ
  departureCountry,
  departureCity,
  departureStation,
  departureDate,
  departureTime,

  // Informations d'arrivée
  arrivalCountry,
  arrivalCity,
  arrivalStation,
  arrivalDate,
  arrivalTime,

  handLuggageCount,
  holdLuggageCount,

  // Informations générales
  autocarNumber,
  company,
}: {
  departureCountry: string;
  departureCity: string;
  departureStation: string;
  departureDate: string;
  departureTime: string;
  arrivalCountry: string;
  arrivalCity: string;
  arrivalStation: string;
  arrivalDate: string;
  arrivalTime: string;
  autocarNumber: string;
  company: string;
  handLuggageCount: number;
  holdLuggageCount: number;
}) => (
  <div className="bg-[#42779A] p-4 font-poppins">
    {/* Section supérieure : Dates, lieux et avion aligné */}
    <div className="flex items-center justify-between">
      <DateSection
        date={departureDate}
        country={departureCountry}
        city={departureCity}
        station={departureStation}
        align="left"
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
        station={arrivalStation}
        align="right"
      />
    </div>

    <hr className="my-4 border-t border-white/40" />

    <div className="flex items-center justify-between mt-4">
      <AutocarDetails
        company={company}
        autocarNumber={autocarNumber}
        time={departureTime}
        station={departureStation}
        isDeparture={true}
      />
      <BaggageSection
        handLuggageCount={handLuggageCount}
        holdLuggageCount={holdLuggageCount}
      />
      <AutocarDetails
        company={company}
        autocarNumber={autocarNumber}
        time={arrivalTime}
        station={arrivalStation}
        isDeparture={false}
      />
    </div>
  </div>
);

export default AutocarItinerary;
