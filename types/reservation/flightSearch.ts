import { z } from "zod";

export type TripType = "ALLER_SIMPLE" | "ALLER_RETOUR";

export interface FlightSearchFormData {
  departure: string;
  arrival: string;
  tripType: TripType;
  adults: number;
  childrens: number;
  childrenAges: number[];
  departureDate: string;
  returnDate: string;
}

export const flightSearchSchema = z
  .object({
    departure: z.string().min(1, "La ville de départ est requise"),
    arrival: z.string().min(1, "La ville d'arrivée est requise"),
    tripType: z.enum(["ALLER_SIMPLE", "ALLER_RETOUR"]),
    adults: z.number().min(1, "Au moins 1 adulte est requis"),
    childrens: z
      .number()
      .min(0, "Le nombre d'enfants ne peut pas être négatif"),
    childrenAges: z.array(
      z.number().min(0).max(18, "L'âge maximum est 18 ans")
    ),
    departureDate: z.string().min(1, "La date de départ est requise"),
    returnDate: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.tripType === "ALLER_RETOUR") {
        return data.returnDate && data.returnDate.length > 0;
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
      return data.childrenAges.length === data.childrens;
    },
    {
      message: "L'âge de chaque enfant doit être renseigné",
      path: ["childrenAges"],
    }
  );

export type FlightSearchSchema = z.infer<typeof flightSearchSchema>;
