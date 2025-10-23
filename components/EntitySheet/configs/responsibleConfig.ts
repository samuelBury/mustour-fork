import { ResponsibleEmployeeFormData } from "@/types/company";

/**
 * Configuration pour le responsable d'une entité
 * Utilise ResponsibleEmployeeFormData qui rend tous les champs optionnels
 * permettant de sauvegarder une company sans responsable
 */

// Le responsable utilise le type ResponsibleEmployeeFormData
export type ResponsibleFormData = ResponsibleEmployeeFormData;

// Le responsable utilise exactement la même configuration que les employés de company
// Pas besoin de configuration spécifique, on utilise directement la config company dans ResponsibleBlock
