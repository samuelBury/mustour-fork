import { useReducer } from "react";
import { RestorationState, RestorationAction } from "@/types/restoration";

const initialState: RestorationState = {
  restorationLines: [],
  selectedMealOption: "",
  currentEditingType: "",
  currentEditingLineId: null,
  currentMeals: [],
  customMealNames: {},
  tempData: {},
};

function restorationReducer(
  state: RestorationState,
  action: RestorationAction
): RestorationState {
  switch (action.type) {
    case "SET_RESTORATION_LINES":
      return { ...state, restorationLines: action.payload };

    case "SET_SELECTED_MEAL_OPTION":
      return { ...state, selectedMealOption: action.payload };

    case "SET_CURRENT_EDITING_TYPE":
      return { ...state, currentEditingType: action.payload };

    case "SET_CURRENT_EDITING_LINE_ID":
      return { ...state, currentEditingLineId: action.payload };

    case "SET_CURRENT_MEALS":
      return { ...state, currentMeals: action.payload };

    case "ADD_CUSTOM_MEAL_NAME":
      return {
        ...state,
        customMealNames: {
          ...state.customMealNames,
          [action.payload.key]: action.payload.name,
        },
      };

    case "SET_CUSTOM_MEAL_NAMES":
      return { ...state, customMealNames: action.payload };

    case "SET_TEMP_DATA":
      return { ...state, tempData: action.payload };

    case "ADD_RESTORATION_LINE":
      return {
        ...state,
        restorationLines: [...state.restorationLines, action.payload],
      };

    case "UPDATE_RESTORATION_LINE":
      return {
        ...state,
        restorationLines: state.restorationLines.map((line) =>
          line.id === action.payload.id ? action.payload.line : line
        ),
      };

    case "REMOVE_RESTORATION_LINE":
      return {
        ...state,
        restorationLines: state.restorationLines.filter(
          (line) => line.id !== action.payload
        ),
      };

    case "REMOVE_CURRENT_MEAL":
      const mealToRemove = action.payload;
      const newCurrentMeals = state.currentMeals.filter(
        (meal) => meal !== mealToRemove
      );
      const newTempData = { ...state.tempData };
      
      Object.keys(newTempData).forEach((ageTypeId) => {
        if (newTempData[ageTypeId][mealToRemove]) {
          delete newTempData[ageTypeId][mealToRemove];
        }
      });

      return {
        ...state,
        currentMeals: newCurrentMeals,
        tempData: newTempData,
      };

    case "RESET_EDITING":
      return {
        ...state,
        currentEditingType: "",
        currentEditingLineId: null,
        currentMeals: [],
        customMealNames: {},
        selectedMealOption: "",
        tempData: {},
      };

    default:
      return state;
  }
}

export function useRestorationReducer(initialLines: RestorationState["restorationLines"] = []) {
  const [state, dispatch] = useReducer(restorationReducer, {
    ...initialState,
    restorationLines: initialLines,
  });

  return { state, dispatch };
}