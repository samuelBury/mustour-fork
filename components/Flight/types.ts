import { FlightFormData, FlightWithMaxBaggageWeight } from "@/types/flight";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import { Control, UseFieldArrayRemove, UseFormSetValue } from "react-hook-form";

export interface FlightFormProps {
  initialData?: FlightWithMaxBaggageWeight;
  prefilledData?: {
    departureCountry?: string;
    departureCity?: string;
    arrivalCountry?: string;
    arrivalCity?: string;
    departureDate?: string;
    arrivalDate?: string;
    departureTime?: string;
  };
  onSubmit: (
    data: FlightFormData,
    documentsToDelete?: string[]
  ) => Promise<{
    success: boolean;
    error?: string;
    flight?: FlightFormData;
  }>;
  isEdit?: boolean;
}

export interface SeatPurchaseFormProps {
  register: any;
  control: any;
  errors: any;
  fields: Record<string, any>[];
  append: (value: SeatPurchaseItem) => void;
  insert: (index: number, item: SeatPurchaseItem) => void;
  remove: UseFieldArrayRemove;
  onSubmit?: (data: any) => Promise<any>;
  setValue: UseFormSetValue<FlightFormData>;
}

export interface FieldConfig {
  name: string;
  label: string;
  placeholder: string;
  type: string;
  options?: { value: string; label: string }[];
  required?: boolean;
  defaultValue?: string;
}

export interface SectionProps {
  register: any;
  control: any;
  errors: any;
  watch?: any;
}

export interface StopoverSectionProps extends SectionProps {
  fields: Record<string, any>[];
  append: (value: any) => void;
  remove: (index: number) => void;
  validateStopoverDates: (index: number) => {
    isValid: boolean;
    errorMessage?: string;
  };
}

export interface FlightClassSectionProps extends SectionProps {
  fields: Record<string, any>[];
  append: (value: any) => void;
  remove: (index: number) => void;
}

export interface OptionSectionProps extends SectionProps {
  fields: Record<string, any>[];
  append: (value: any) => void;
  remove: (index: number) => void;
}

export interface SeatPurchaseRowProps {
  index: number;
  item: SeatPurchaseItem;
  control: Control<FlightFormData>;
  register: any;
  remove: (index: number) => void;
  errors: any;
  setValue: UseFormSetValue<FlightFormData>;
  variant?: "default" | "agnostic";
}
