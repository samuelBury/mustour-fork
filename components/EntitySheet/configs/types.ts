import { z } from "zod";
import { ComponentType, ReactElement, ReactNode } from "react";
import type { EntityTheme } from "./themes";

export type EntityType = "client" | "company" | "supplier";

export interface FieldConfig {
  name: string;
  label: string;
  type:
    | "text"
    | "email"
    | "phone"
    | "date"
    | "select"
    | "textarea"
    | "number"
    | "file";
  required?: boolean;
  options?: { label: string; value: string }[];
  placeholder?: string;
  icon?: ComponentType<{ className?: string }> | ReactElement;
  className?: {
    container?: string;
    label?: string;
    content?: string;
    containerOuter?: string;
    select?: string;
  };
  hidden?: boolean;
  validation?: z.ZodSchema;
  dependsOn?: string; // Field that this field depends on
  showWhen?: (value: unknown) => boolean; // Condition to show field
}

export interface SectionConfig {
  id: string;
  title: string;
  icon?: ReactNode;
  color?: string;
  fields?: FieldConfig[];
  component?: ComponentType<Record<string, unknown>>; // Custom component for complex sections
  visible?: boolean;
  defaultFolded?: boolean;
  actionButton?: ReactNode;
  className?: {
    title?: string;
    container?: string;
  };
}

export interface EntitySheetConfig {
  entityType: EntityType;
  entityLabel: string;
  schema: z.ZodSchema;
  sections: SectionConfig[];
  apiEndpoint: string;
  apiMethod?: "POST" | "PUT";
  theme?: EntityTheme; // Thème de couleurs pour l'entité (optionnel, utilisera le thème par défaut si absent)
  features?: {
    hasLinkedEntities?: boolean;
    hasSecondaryAddresses?: boolean;
    hasCommercial?: boolean;
    hasDocuments?: boolean;
    hasRating?: boolean;
    hasPhoto?: boolean;
    hasButtons?: boolean;
  };
  transformData?: (data: Record<string, unknown>) => Record<string, unknown>; // Transform data before submission
  defaultValues?: Record<string, unknown>;
  messages?: {
    success?: string;
    error?: string;
  };
}

export interface EntityFormData {
  [key: string]: unknown;
}

export interface EntitySheetProps {
  config: EntitySheetConfig;
  entityData?: Record<string, unknown>; // Existing entity data for editing
  userRole?: string;
}

// Common field schemas that can be reused
export const commonFieldSchemas = {
  email: z
    .string()
    .refine((val) => val === "" || z.string().email().safeParse(val).success, {
      message: "L'adresse email n'est pas valide",
    })
    .optional(),

  phone: z
    .string({
      invalid_type_error:
        "Le numéro de téléphone doit être une chaîne de caractères",
    })
    .optional(),

  required: (message: string) => z.string().min(1, message),

  text: (minLength = 2, message?: string) =>
    z
      .string()
      .min(
        minLength,
        message || `Ce champ doit contenir au moins ${minLength} caractères`
      ),
};

// Transform function to capitalize and trim strings
export function transformStringField(val: string) {
  if (val === "" || val === null || val === undefined) return undefined;
  return val.toLowerCase().trim();
}
