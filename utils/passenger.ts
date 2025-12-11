/**
 * Determine passenger type based on age
 */
export const getPassengerTypeFromAge = (
  age: number | null | undefined
): "adult" | "child" | "baby" => {
  if (age === null || age === undefined) return "adult";
  if (age < 2) return "baby";
  if (age < 18) return "child";
  return "adult";
};
