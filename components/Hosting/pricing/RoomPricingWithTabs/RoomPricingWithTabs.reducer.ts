// ========================================
// REDUCER pour gérer l'état UI
// ========================================
export interface UIState {
  isSaving: boolean;
  message: { type: "error" | "success"; text: string } | null;
  showAvailabilityForm: boolean;
  showBulkPricing: boolean;
  selectedRoomForPricing: string | null;
  validationErrors: Record<string, string>;
}

export type UIAction =
  | { type: "SET_SAVING"; payload: boolean }
  | { type: "SET_MESSAGE"; payload: UIState["message"] }
  | { type: "TOGGLE_AVAILABILITY_FORM" }
  | { type: "TOGGLE_BULK_PRICING" }
  | { type: "SET_SELECTED_ROOM"; payload: string | null }
  | { type: "SET_VALIDATION_ERRORS"; payload: Record<string, string> }
  | { type: "RESET" };

export const uiReducer = (state: UIState, action: UIAction): UIState => {
  switch (action.type) {
    case "SET_SAVING":
      return { ...state, isSaving: action.payload };
    case "SET_MESSAGE":
      return { ...state, message: action.payload };
    case "TOGGLE_AVAILABILITY_FORM":
      return { ...state, showAvailabilityForm: !state.showAvailabilityForm };
    case "TOGGLE_BULK_PRICING":
      return { ...state, showBulkPricing: !state.showBulkPricing };
    case "SET_SELECTED_ROOM":
      return { ...state, selectedRoomForPricing: action.payload };
    case "SET_VALIDATION_ERRORS":
      return { ...state, validationErrors: action.payload };
    case "RESET":
      return {
        ...state,
        showBulkPricing: false,
        selectedRoomForPricing: null,
        message: null,
      };
    default:
      return state;
  }
};