/**
 * Type de retour standardisé pour les server actions
 * Peut être utilisé côté client et serveur
 */
export type ActionResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Type guard pour vérifier si une ActionResponse est un succès
 * @param response - La réponse à vérifier
 * @returns true si la réponse est un succès avec narrowing TypeScript
 */
export function isSuccess<T>(
  response: ActionResponse<T>
): response is { success: true; data: T } {
  return response.success === true;
}

/**
 * Type guard pour vérifier si une ActionResponse est une erreur
 * @param response - La réponse à vérifier
 * @returns true si la réponse est une erreur avec narrowing TypeScript
 */
export function isError<T>(
  response: ActionResponse<T>
): response is { success: false; error: string } {
  return response.success === false;
}
