"use client";

import { Plane, MapPinned, Calendar } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import PassengerSelector from "@/components/Form/PassengerSelector";
import { useFlightSearch } from "@/hooks/useFlightSearch";
import {
  TripType,
  FlightSearchFormData,
} from "@/types/reservation/flightSearch";
import Button from "@/components/Button";

interface FlightSearchBlockProps {
  initialData?: FlightSearchFormData;
  onSearchDataChange?: (data: FlightSearchFormData) => void;
}

const FlightSearchBlock = ({
  initialData,
  onSearchDataChange,
}: FlightSearchBlockProps) => {
  const {
    register,
    errors,
    tripType,
    adults,
    childrens,
    childrenAges,
    babies,
    babiesAges,
    handleBabiesChange,
    handleBabyAgeChange,
    handleAdultsChange,
    handleChildrenChange,
    handleChildAgeChange,
    handleTripTypeChange,
    handleSubmit,
    notifyChange,
  } = useFlightSearch({ initialData, onSearchDataChange });

  const tripTypeOptions = [
    { value: "ALLER_SIMPLE", label: "Aller simple" },
    { value: "ALLER_RETOUR", label: "Aller-retour" },
  ];

  return (
    <BlockTitle
      title="Recherche de vol"
      icon={<Plane className="w-5 h-5" />}
      color="#1B4965"
      defaultFolded={false}
      rightElementOutside={
        <div className="ml-4">
          {" "}
          <LabelBlock label="Type de voyage" error={errors.tripType?.message}>
            <Select
              options={tripTypeOptions}
              value={tripType}
              onChange={(e) => handleTripTypeChange(e.target.value as TripType)}
              className="w-full"
            />
          </LabelBlock>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-1">
          <LabelBlock
            label="Ville de départ"
            icon={MapPinned}
            error={errors.departure?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Input
              {...register("departure", {
                onChange: notifyChange,
              })}
              placeholder="Ville de départ"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            label="Vers"
            icon={MapPinned}
            error={errors.arrival?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Input
              {...register("arrival", {
                onChange: notifyChange,
              })}
              placeholder="Ville d'arrivée"
              className="w-full"
            />
          </LabelBlock>

          <LabelBlock
            label="Date de départ"
            icon={Calendar}
            error={errors.departureDate?.message}
            className={{
              containerOuter: "max-w-none",
            }}
          >
            <Input
              {...register("departureDate", {
                onChange: notifyChange,
              })}
              type="date"
              className="w-full"
            />
          </LabelBlock>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {tripType === "ALLER_RETOUR" && (
            <>
              <LabelBlock
                label="Ville de retour"
                icon={MapPinned}
                error={errors.return?.message}
                className={{
                  containerOuter: "max-w-none",
                  label: "bg-[#F97316] after:bg-[#F97316] text-white",
                }}
              >
                <Input
                  {...register("return", {
                    onChange: notifyChange,
                  })}
                  placeholder="Ville de retour"
                  className="w-full"
                />
              </LabelBlock>

              <LabelBlock
                label="Vers"
                icon={MapPinned}
                error={errors.returnArrival?.message}
                className={{
                  containerOuter: "max-w-none",
                  label: "bg-[#F97316] after:bg-[#F97316] text-white",
                }}
              >
                <Input
                  {...register("returnArrival", {
                    onChange: notifyChange,
                  })}
                  placeholder="Vers"
                  className="w-full"
                />
              </LabelBlock>
              <LabelBlock
                label="Date de retour"
                icon={Calendar}
                error={errors.returnDate?.message}
                className={{
                  containerOuter: "max-w-none",
                  label: "bg-[#F97316] after:bg-[#F97316] text-white",
                }}
              >
                <Input
                  {...register("returnDate", {
                    onChange: notifyChange,
                  })}
                  type="date"
                  className="w-full"
                />
              </LabelBlock>
            </>
          )}
        </div>
        {/* TODO mettre ça dans un bloc overlay */}
        <PassengerSelector
          adults={adults}
          childrens={childrens}
          childrenAges={childrenAges}
          babies={babies}
          babiesAges={babiesAges}
          onBabiesChange={handleBabiesChange}
          onBabyAgeChange={handleBabyAgeChange}
          onAdultsChange={handleAdultsChange}
          onChildrenChange={handleChildrenChange}
          onChildAgeChange={handleChildAgeChange}
          errors={{
            adults: errors.adults?.message,
            childrens: errors.childrens?.message,
            childrenAges: errors.childrenAges?.map((error) => error?.message),
            babies: errors.babies?.message,
          }}
        />
      </div>
      <Button onClick={handleSubmit}>Rechercher</Button>
    </BlockTitle>
  );
};

export default FlightSearchBlock;
