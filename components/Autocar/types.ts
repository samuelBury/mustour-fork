import { AutocarFormData, AutocarWithMaxBaggageWeight } from "@/types/autocar";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import { Control, UseFieldArrayRemove, UseFormSetValue } from "react-hook-form";

export interface AutocarFormProps {
  initialData?: AutocarWithMaxBaggageWeight;
  prefilledData?: Partial<AutocarFormData>;
  onSubmit: (
    data: AutocarFormData,
    documentsToDelete?: string[]
  ) => Promise<{
    success: boolean;
    error?: string;
    autocar?: AutocarFormData;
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
  setValue: UseFormSetValue<AutocarFormData>;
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

export interface AutocarClassSectionProps extends SectionProps {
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
  control: Control<AutocarFormData>;
  register: any;
  remove: (index: number) => void;
  errors: any;
  setValue: UseFormSetValue<AutocarFormData>;
  variant?: "default" | "agnostic";
}
