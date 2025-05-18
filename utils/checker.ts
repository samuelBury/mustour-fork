export const isEmpty = (obj: unknown): boolean => {
  if (obj === null || obj === undefined) {
    return true;
  }

  if (obj instanceof File) {
    return obj.size === 0;
  }

  if (typeof obj === "object") {
    if (Array.isArray(obj)) {
      return obj.length === 0 || obj.every((element) => element === null);
    } else if (obj instanceof Map || obj instanceof Set) {
      return obj.size === 0;
    } else {
      return Object.entries(obj).length === 0;
    }
  }

  return false;
};

/**
 * Vérifie si au moins un champ de l'objet a une valeur valide (non null, non undefined)
 * @param params Objet contenant les paramètres à vérifier
 * @returns `true` si au moins un paramètre est rempli, `false` sinon
 */
export const checkFields = (
  params: Record<string, string | null | undefined>
): boolean => {
  return Object.values(params).some((value) => !!value);
};
