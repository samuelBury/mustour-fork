import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import type { ActionResponse } from "./types";

/**
 * Wrapper générique pour les server actions qui gère automatiquement :
 * - La validation de session
 * - La vérification de l'organizationId
 * - La gestion d'erreur standardisée
 * - Le format de retour unifié
 *
 * @template TArgs - Type des arguments de la fonction (tableau)
 * @template TResult - Type du résultat en cas de succès
 * @param handler - Fonction à exécuter qui reçoit (organizationId, ...args)
 * @param errorMessage - Message d'erreur personnalisé en cas d'échec
 * @returns Une fonction wrapper qui retourne ActionResponse<TResult>
 *
 * @example
 * export const myAction = withAuth(
 *   async (organizationId: string, param1: string, param2: number) => {
 *     return await someService.doSomething(param1, param2, organizationId);
 *   },
 *   "Erreur lors de l'opération"
 * );
 */
export function withAuth<TArgs extends unknown[], TResult>(
  handler: (organizationId: string, ...args: TArgs) => Promise<TResult>,
  errorMessage: string = "Une erreur est survenue"
) {
  return async (...args: TArgs): Promise<ActionResponse<TResult>> => {
    try {
      // Validation de session
      const { user } = await validateSession();

      if (!user?.organizationId) {
        return {
          success: false,
          error: "Non authentifié ou organisation manquante",
        };
      }

      // Exécution du handler avec l'organizationId en premier paramètre
      const result = await handler(user.organizationId, ...args);

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      logger({
        message: errorMessage,
        context: error,
      }).error();
      return { success: false, error: errorMessage };
    }
  };
}
