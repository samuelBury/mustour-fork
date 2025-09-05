import React from "react";
import Button from "@/components/Button";
import AllotmentManager from "@/components/Hosting/Allotment/AllotmentManager";
import { AllotmentProvider } from "@/contexts/AllotmentContext";
import PricingDateManager from "@/components/Pricing/PricingDateManager";
import DateBasedPricingView from "@/components/Pricing/DateBasedPricingView";
import SaleFromPurchaseDates from "@/components/Pricing/SaleFromPurchaseDates";
import PricingContent from "@/components/Pricing/PricingContent";
import { PricingType } from "@prisma/client";
import { RenderContentProps } from "./types";
import { UsePricingDatesReturn } from "@/hooks/usePricingDates";
// ========================================
// RENDER CONTENT selon l'onglet actif
// ========================================

export const RenderContent: React.FC<RenderContentProps> = ({
  activeTab,
  viewMode,
  purchaseDatesWrapped,
  allotmentDatesWrapped,
  saleDatesWrapped,
  purchaseDatesData,
  currentPricingDate,
  handleDeselectDate,
  ui,
  dispatch,
  hasAvailabilities,
  availabilityData,
  periodId,
  subPeriodId,
  handleAvailabilitySuccess,
  filteredRooms,
  currentSelectedRoomIds,
  roomsPricing,
  availabilitiesByType,
  handleSelectAll,
  handleRoomSelection,
  handleBulkInitialize,
  handlePricingClick,
  handleSubmit,
  handleSave,
  handleFormError,
  pricingFormProps,
  hostingId,
  periodName,
  rooms,
  getAvailableRoomCount,
  periodDates,
  handleSaveAllotments,
}) => {
  // PURCHASE
  if (activeTab === PricingType.PURCHASE && purchaseDatesWrapped) {
    if (viewMode === "dates" || !purchaseDatesWrapped.activeDate) {
      return (
        <PricingDateManager
          mode="purchase"
          pricingDates={purchaseDatesWrapped as UsePricingDatesReturn}
        />
      );
    }
    return (
      <DateBasedPricingView
        activePricingDate={currentPricingDate}
        onBackToDates={handleDeselectDate}
        mode="purchase"
        showAvailabilityForm={ui.showAvailabilityForm}
        hasAvailabilities={hasAvailabilities}
        availabilityData={availabilityData}
        periodId={periodId}
        subPeriodId={subPeriodId}
        pricingType={activeTab}
        onAvailabilitySuccess={handleAvailabilitySuccess}
        onShowAvailabilityForm={() =>
          dispatch({ type: "TOGGLE_AVAILABILITY_FORM" })
        }
        filteredRooms={filteredRooms}
        selectedRoomIds={currentSelectedRoomIds}
        roomsPricing={roomsPricing}
        availabilitiesByType={availabilitiesByType}
        onSelectAll={handleSelectAll}
        onRoomSelection={handleRoomSelection}
        onBulkInitialize={handleBulkInitialize}
        onPricingClick={handlePricingClick}
        onSave={handleSubmit(handleSave, handleFormError)}
        isSaving={ui.isSaving}
        showBulkPricing={ui.showBulkPricing}
        onShowBulkPricing={() => dispatch({ type: "TOGGLE_BULK_PRICING" })}
        pricingFormProps={pricingFormProps}
      />
    );
  }

  // ALLOTMENT
  if (activeTab === PricingType.ALLOTMENT && allotmentDatesWrapped) {
    return (
      <div className="bg-gray-50 rounded-lg p-6">
        <AllotmentProvider
          hostingId={hostingId}
          periodId={periodId}
          subPeriodId={subPeriodId}
          periodName={periodName}
          availableRooms={rooms.map((room) => ({
            id: room.id,
            name: room.name,
            type: room.type,
            totalRooms: room.totalRooms,
            adults: room.adults,
            children: room.children,
            infants: room.infants,
            photo: room.photo,
          }))}
          getAvailableRoomCount={getAvailableRoomCount}
          periodStartDate={periodDates.startDate}
          periodEndDate={periodDates.endDate}
          getFieldError={(field) => ui.validationErrors[field]}
          onSave={handleSaveAllotments}
        >
          <AllotmentManager />
        </AllotmentProvider>
      </div>
    );
  }

  // SALE
  if (activeTab === PricingType.SALE) {
    // Avec dates d'achat
    if (purchaseDatesData?.length > 0 && saleDatesWrapped) {
      if (viewMode === "dates" || !saleDatesWrapped.activeDate) {
        return (
          <SaleFromPurchaseDates
            dates={saleDatesWrapped.dates.map((date) => ({
              id: date.id,
              date: date.date,
              isActive: date.isActive,
              hasData: date.hasData,
              readonly: date.readonly,
            }))}
            onSelectDate={saleDatesWrapped.selectDate}
          />
        );
      }
      return (
        <div className="space-y-4">
          <Button
            type="button"
            onClick={handleDeselectDate}
            variant="outline"
            className="mb-4"
          >
            ← Retour aux dates
          </Button>
          <PricingContent
            showAvailabilityForm={ui.showAvailabilityForm}
            hasAvailabilities={hasAvailabilities}
            availabilityData={availabilityData}
            periodId={periodId}
            subPeriodId={subPeriodId}
            pricingType={activeTab}
            onAvailabilitySuccess={handleAvailabilitySuccess}
            onShowAvailabilityForm={() =>
              dispatch({ type: "TOGGLE_AVAILABILITY_FORM" })
            }
            filteredRooms={filteredRooms}
            selectedRoomIds={currentSelectedRoomIds}
            roomsPricing={roomsPricing}
            availabilitiesByType={availabilitiesByType}
            onSelectAll={handleSelectAll}
            onRoomSelection={handleRoomSelection}
            onBulkInitialize={handleBulkInitialize}
            onPricingClick={handlePricingClick}
            handleSubmit={handleSubmit}
            onSave={handleSave}
            handleFormError={handleFormError}
            isSaving={ui.isSaving}
            showBulkPricing={ui.showBulkPricing}
            onShowBulkPricing={() => dispatch({ type: "TOGGLE_BULK_PRICING" })}
            pricingFormProps={pricingFormProps}
            readOnlyAvailabilities={true}
          />
        </div>
      );
    }

    // Sans dates d'achat
    return (
      <PricingContent
        showAvailabilityForm={ui.showAvailabilityForm}
        hasAvailabilities={hasAvailabilities}
        availabilityData={availabilityData}
        periodId={periodId}
        subPeriodId={subPeriodId}
        pricingType={activeTab}
        onAvailabilitySuccess={handleAvailabilitySuccess}
        onShowAvailabilityForm={() =>
          dispatch({ type: "TOGGLE_AVAILABILITY_FORM" })
        }
        filteredRooms={filteredRooms}
        selectedRoomIds={currentSelectedRoomIds}
        roomsPricing={roomsPricing}
        availabilitiesByType={availabilitiesByType}
        onSelectAll={handleSelectAll}
        onRoomSelection={handleRoomSelection}
        onBulkInitialize={handleBulkInitialize}
        onPricingClick={handlePricingClick}
        handleSubmit={handleSubmit}
        onSave={handleSave}
        handleFormError={handleFormError}
        isSaving={ui.isSaving}
        showBulkPricing={ui.showBulkPricing}
        onShowBulkPricing={() => dispatch({ type: "TOGGLE_BULK_PRICING" })}
        pricingFormProps={pricingFormProps}
      />
    );
  }

  return null;
};
