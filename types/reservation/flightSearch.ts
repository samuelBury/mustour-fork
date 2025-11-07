import { z } from "zod";

export type TripType = "ALLER_SIMPLE" | "ALLER_RETOUR";

export interface FlightSearchFormData {
  departure: string;
  return: string;
  returnArrival: string;
  arrival: string;
  tripType: TripType;
  adults: number;
  childrens: number;
  childrenAges: number[];
  babies: number;
  babiesAges: number[];
  departureDate: string;
  returnDate: string;
}

export const flightSearchSchema = z
  .object({
    departure: z.string().optional(),
    arrival: z.string().optional(),
    tripType: z.enum(["ALLER_SIMPLE", "ALLER_RETOUR"]).optional().nullable(),
    return: z.string().optional(),
    returnArrival: z.string().optional(),
    adults: z.number().min(1, "Au moins 1 adulte est requis"),
    childrens: z
      .number()
      .min(0, "Le nombre d'enfants ne peut pas être négatif"),
    childrenAges: z.array(
      z.number().min(0).max(18, "L'âge maximum est 18 ans")
    ),
    babies: z.number().min(0, "Le nombre de bébés ne peut pas être négatif"),
    babiesAges: z.array(z.number().min(0).max(18, "L'âge maximum est 18 ans")),
    departureDate: z.string().optional(),
    returnDate: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.tripType === "ALLER_RETOUR") {
        return (
          data.returnDate &&
          data.returnDate.length > 0 &&
          data.returnDate !== ""
        );
      }
      return true;
    },
    {
      message: "La date de retour est requise pour un aller-retour",
      path: ["returnDate"],
    }
  )
  .refine(
    (data) => {
      return data.childrenAges?.length === data.childrens;
    },
    {
      message: "L'âge de chaque enfant doit être renseigné",
      path: ["childrenAges"],
    }
  )
  .refine(
    (data) => {
      return data.babiesAges?.length === data.babies;
    },
    {
      message: "L'âge de chaque bébé doit être renseigné",
      path: ["babiesAges"],
    }
  );

export type FlightSearchSchema = z.infer<typeof flightSearchSchema>;
