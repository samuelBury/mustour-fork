import { PricingType } from "@prisma/client";
import {
  PricingDate,
  RoomType as RoomTypeFromPricing,
} from "@/types/hostingPricing";
import { UIAction, UIState } from "./RoomPricingWithTabs.reducer";
import {
  RoomAvailabilityFormData,
  RoomAvailabilityWithRoom,
} from "@/types/hosting";
import {
  AllotmentData,
  RoomPricing,
  RoomPricingFormData,
  RoomSelectionsByDate,
  PricingFormProps,
} from "@/types/hostingPricing";
import {
  FieldErrors,
  UseFormHandleSubmit,
  UseFormSetValue,
} from "react-hook-form";

// Types partagés entre les interfaces
type ActiveTab = PricingType;
type ViewMode = "dates" | "pricing";
type CurrentSelectedRoomIds = string[];
type SelectedRoomForPricing = string | null;
type UIDispatch = React.Dispatch<UIAction>;
type AvailabilitiesByType = RoomAvailabilityWithRoom[] | undefined;
type GetAvailableRoomCount = (
  room: RoomTypeFromPricing,
  startDate: Date,
  endDate: Date
) => number;
type PeriodDates = { startDate: Date; endDate: Date };
type HostingId = string;
type PeriodId = string;
type SubPeriodId = string | null | undefined;
type RoomsPricing = RoomPricing[];
type HandleSubmit = UseFormHandleSubmit<RoomPricingFormData>;
type HandleSave = (data: RoomPricingFormData) => Promise<void>;
type HandleFormError = (errors: FieldErrors<RoomPricingFormData>) => void;
type PurchaseDatesData = PricingDate[];
type SetValueFn = UseFormSetValue<RoomPricingFormData>;

type ExtendedDate =
  | PricingDate
  | {
      id: string;
      date: Date;
      isActive: boolean;
      hasData?: boolean;
      type: "purchase" | "allotment";
      readonly?: true;
    };

type SimplifiedDateHook = {
  dates: ExtendedDate[];
  activeDateId: string | null;
  activeDate?: ExtendedDate;
  selectDate: (id: string) => void;
  markDateAsHavingData?: (id: string) => void;
};

export interface RenderContentProps {
  activeTab: ActiveTab;
  viewMode: ViewMode;
  purchaseDatesWrapped: SimplifiedDateHook | null;
  allotmentDatesWrapped: SimplifiedDateHook | null;
  saleDatesWrapped: SimplifiedDateHook | null;
  purchaseDatesData: PurchaseDatesData;
  currentPricingDate: {
    dateId: string | null | undefined;
    date: string | undefined;
  };
  handleDeselectDate: () => void;
  ui: UIState;
  dispatch: UIDispatch;
  hasAvailabilities: boolean;
  availabilityData: RoomAvailabilityFormData;
  periodId: PeriodId;
  subPeriodId: SubPeriodId;
  handleAvailabilitySuccess: () => Promise<void>;
  filteredRooms: RoomTypeFromPricing[];
  currentSelectedRoomIds: CurrentSelectedRoomIds;
  roomsPricing: RoomsPricing;
  availabilitiesByType: AvailabilitiesByType;
  handleSelectAll: () => void;
  handleRoomSelection: (roomId: string) => void;
  handleBulkInitialize: () => void;
  handlePricingClick: (roomId: string) => void;
  handleSubmit: HandleSubmit;
  handleSave: HandleSave;
  handleFormError: HandleFormError;
  pricingFormProps: PricingFormProps;
  hostingId: HostingId;
  periodName?: string;
  rooms: RoomTypeFromPricing[];
  getAvailableRoomCount: GetAvailableRoomCount;
  periodDates: PeriodDates;
  handleSaveAllotments: (allotments: AllotmentData[]) => Promise<void>;
}

export interface HandlersProps {
  activeTab: ActiveTab;
  currentSelectedRoomIds: CurrentSelectedRoomIds;
  selectedRoomForPricing: SelectedRoomForPricing;
  purchaseDatesWrapped: SimplifiedDateHook | null;
  allotmentDatesWrapped: SimplifiedDateHook | null;
  saleDatesWrapped: SimplifiedDateHook | null;
  isSaleFromPurchase: boolean;
  onSubmit: (data: RoomPricingFormData) => Promise<{ success: boolean } | void>;
  showMessage: (type: "error" | "success", text: string) => void;
  scrollToTop: () => void;
  dispatch: UIDispatch;
  getCurrentDatesHook: () => SimplifiedDateHook | null;
  availabilitiesByType: AvailabilitiesByType;
  rooms: RoomTypeFromPricing[];
  getAvailableRoomCount: GetAvailableRoomCount;
  periodDates: PeriodDates;
  hostingId: HostingId;
  periodId: PeriodId;
  subPeriodId: SubPeriodId;
  refreshAvailabilities: () => Promise<void>;
  roomsPricing: RoomsPricing;
  setValue: SetValueFn;
  initializeRoomPricing: (roomId: string) => void;
  filteredRooms: RoomTypeFromPricing[];
  selectedRoomIdsByDate: RoomSelectionsByDate;
  setSelectedRoomIdsByDate: React.Dispatch<
    React.SetStateAction<RoomSelectionsByDate>
  >;
  setViewMode: (mode: ViewMode) => void;
  purchaseDatesData: PurchaseDatesData;
}
