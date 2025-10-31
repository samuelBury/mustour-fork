import { User } from "lucia";
import { z } from "zod";
import { FieldErrors } from "react-hook-form";

export const fileSchema = z.instanceof(File);

export type FileType = z.infer<typeof fileSchema>;

export const SignUpSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
});

export const SignInSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z
    .string()
    .min(6, { message: "Le mot de passe doit contenir au moins 6 caractères" }),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
});

export const ResetPasswordSchema = z
  .object({
    password: z.string().min(6, {
      message: "Le mot de passe doit contenir au moins 6 caractères",
    }),
    confirmPassword: z.string().min(6, {
      message: "Le mot de passe doit contenir au moins 6 caractères",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export type Navigation = {
  name: string;
  href: string;
  current: boolean;
};

export interface ExtendedUser extends User {
  email: string;
  profilePictureUrl: string;
  name: string;
  id: string;
}

export interface GoogleUser {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  picture: string;
  locale: string;
}

export interface QuotaInfo {
  remaining: number;
  total: number;
  productName: string;
  product?: {
    name: string;
    quota: number;
  };
}

export interface FeatureInfo {
  label: string;
}
export interface UseQuotaResult {
  userId: string | null;
  productName: string | null;
  quotaInfo: QuotaInfo | null;
  isLoading: boolean;
  error: string | null;
  canUseProduct: boolean;
  remaining: number;
  features: FeatureInfo[];
  quotas: QuotaInfo[];
  fetchQuotaInfo: () => Promise<void>;
  decrementQuota: (amount?: number) => Promise<void>;
}

export type PricingPlan = {
  planTitle: string;
  price: number;
  timeline: string;
  currency: string;
  link: string;
  priceId: string;
  description: string;
  stripeTimeline: "MONTHLY" | "YEARLY" | "ONETIME";
  products: {
    name: string;
    quota: number;
  }[];
  features: {
    label: string;
    isActive: boolean;
  }[];
};

export interface ExtendedPricingPlan extends PricingPlan {
  monthlyEquivalent?: number;
  discount?: number;
}

export const documentSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  size: z.number().optional(),
  type: z.string().optional(),
  url: z.string().optional(),
  file: fileSchema.optional(),
});

export type DocumentData = z.infer<typeof documentSchema>;

export interface DocumentUploadData extends DocumentData {
  file: File;
  url: string;
}

export type EntityType =
  | "flight"
  | "trip"
  | "autocar"
  | "client"
  | "pricingPeriod";

export interface FormWithDocuments {
  documents?: DocumentData[];
  [key: string]: unknown;
}

export interface Column<T> {
  key: string;
  header: string | React.ReactNode;
  cell: (item: T, index: number) => React.ReactNode;
}

export interface SearchTypeRowProps<T> {
  item: T;
  index: number;
  columns: Column<T>[];
  onRemove?: (index: number) => void;
  actions?: (item: T, index: number) => React.ReactNode;
  rowClassName?: string;
  cellClassName?: string;
  errors?: FieldErrors<T>;
}

export const createOptionalNumberFromString = () => {
  return z
    .union([z.string(), z.number()])
    .optional()
    .nullable()
    .transform((val) => {
      if (
        val === null ||
        val === undefined ||
        val === "" ||
        val === "null" ||
        val === "undefined"
      ) {
        return null;
      }
      if (typeof val === "number") {
        return isNaN(val) ? null : val;
      }
      const num = parseFloat(val);
      return isNaN(num) ? null : num;
    });
};

export type AgeType = {
  id: string;
  baseType: string;
  label: string;
  minAge: number;
  maxAge: number;
  iconPath?: string;
  outsideParentRoom?: boolean;
  ageUnit?: "YEARS" | "MONTHS";
  includeAgeRange?: boolean;
  isSingleRoom?: boolean;
  maxAgeDeltaInMonths?: number | null;
};

export interface FlightAgeType {
  id: string;
  flightId: string;
  ageTypeId: string;
  order: number;
  isActive: boolean;
  ageType: AgeType;
}
