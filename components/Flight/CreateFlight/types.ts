import { FlightFormData } from "@/types/flight";
import { UseFieldArrayRemove, UseFormSetValue } from "react-hook-form";

// Types et interfaces pour les composants de création/édition de vol

export interface FlightFormProps {
  initialData?: FlightFormData;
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
  append: (value: any) => void;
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
