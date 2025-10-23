import { LinkedEmployeeFormData } from "@/types/company";

/**
 * Configuration pour le responsable d'une entité
 * Utilise le même type que les employés (LinkedEmployeeFormData)
 */

// Le responsable utilise le même type que les employés
export type ResponsibleFormData = LinkedEmployeeFormData;

// Le responsable utilise exactement la même configuration que les employés de company
// Pas besoin de configuration spécifique, on utilise directement la config company dans ResponsibleBlock
