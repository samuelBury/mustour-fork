export interface MealData {
  included: boolean;
  buyingPrice?: number | null;
  sellingPrice?: number | null;
}

export interface RestorationLine {
  id: string;
  type: string;
  label: string;
  meals: Record<string, Record<string, MealData>>;
}

export const MEAL_OPTIONS = {
  breakfast: {
    value: "breakfast",
    label: "Petit-déjeuner",
    meals: ["petit-dejeuner"],
  },
  halfBoard: {
    value: "demi-pension",
    label: "Demi-pension",
    meals: ["petit-dejeuner", "dejeuner", "diner"],
  },
  fullBoard: {
    value: "pension-complete",
    label: "Pension complète",
    meals: ["petit-dejeuner", "dejeuner", "diner"],
  },
  allInclusive: {
    value: "all-inclusive",
    label: "All inclusive",
    meals: ["petit-dejeuner", "dejeuner", "diner", "all"],
  },
} as const;

export interface RestorationState {
  restorationLines: RestorationLine[];
  selectedMealOption: string;
  currentEditingType: string;
  currentEditingLineId: string | null;
  currentMeals: string[];
  customMealNames: Record<string, string>;
  tempData: Record<string, Record<string, MealData>>;
}

export type RestorationAction =
  | { type: "SET_RESTORATION_LINES"; payload: RestorationLine[] }
  | { type: "SET_SELECTED_MEAL_OPTION"; payload: string }
  | { type: "SET_CURRENT_EDITING_TYPE"; payload: string }
  | { type: "SET_CURRENT_EDITING_LINE_ID"; payload: string | null }
  | { type: "SET_CURRENT_MEALS"; payload: string[] }
  | { type: "ADD_CUSTOM_MEAL_NAME"; payload: { key: string; name: string } }
  | { type: "SET_CUSTOM_MEAL_NAMES"; payload: Record<string, string> }
  | { type: "SET_TEMP_DATA"; payload: Record<string, Record<string, MealData>> }
  | { type: "ADD_RESTORATION_LINE"; payload: RestorationLine }
  | { type: "UPDATE_RESTORATION_LINE"; payload: { id: string; line: RestorationLine } }
  | { type: "REMOVE_RESTORATION_LINE"; payload: string }
  | { type: "RESET_EDITING" }
  | { type: "REMOVE_CURRENT_MEAL"; payload: string };