import { z } from "zod";

/**
 * Type pour une capacité de chambre avec son état activé/désactivé
 */
export interface ReservationRoomCapacity {
  id: string;
  capacity: number;
  enabled: boolean;
  settingsId: string;
}

/**
 * Type pour une catégorie de suite
 */
export interface ReservationSuiteCategory {
  id: string;
  label: string;
  enabled: boolean;
  settingsId: string;
}

/**
 * Configuration complète des réservations
 */
export interface ReservationConfig {
  roomCapacities: ReservationRoomCapacity[];
  suiteCategories: ReservationSuiteCategory[];
}

/**
 * Schéma Zod pour la validation de la capacité de chambre
 */
export const reservationRoomCapacitySchema = z.object({
  capacity: z.number().int().min(1).max(10),
  enabled: z.boolean(),
});

/**
 * Schéma Zod pour la validation de la catégorie de suite
 */
export const reservationSuiteCategorySchema = z.object({
  label: z.string().min(1, "Le label est requis"),
  enabled: z.boolean().optional().default(true),
});

/**
 * Schéma Zod pour la configuration complète
 */
export const reservationConfigSchema = z.object({
  roomCapacities: z.array(reservationRoomCapacitySchema),
  suiteCategories: z.array(reservationSuiteCategorySchema),
});

/**
 * Type inféré du schéma Zod
 */
export type ReservationConfigInput = z.infer<typeof reservationConfigSchema>;
