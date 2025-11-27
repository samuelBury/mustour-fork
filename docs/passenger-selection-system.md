# Passenger Selection System

## Purpose

Allows assigning passengers to flight seats with age-based pricing during reservation creation.

## Core Flow

1. User searches for flights in `ReservationForm`
2. Results display in `OrganigrammeTable` format
3. User clicks a flight row to open `PassengerSelectionPanel`
4. User selects a price cell (class + category + age type)
5. User checks passengers eligible for that price
6. Selections are stored via `usePassengerSelections` hook
7. Quote can be created with `useReservationQuotes`

## Key Components

| Component | Role |
|-----------|------|
| `FlightSearchBlock` | Flight search form with passenger count |
| `FlightSearchResults` | Displays merged trip items + search results |
| `PassengerSelectionPanel` | Price matrix + passenger checkboxes |
| `ReservationRowActions` | Shows selection status per row |

## Data Structures

```typescript
// Passenger info derived from search form
interface PassengerInfo {
  type: "adult" | "child" | "baby";
  index: number;
  label: string;
  age?: number;  // Required for children/babies
}

// Single passenger assignment to a seat
interface PassengerSeatAssignment {
  passengerType: "adult" | "child" | "baby";
  passengerIndex: number;
  seatClass: string;
  category: string;
  ageTypeId: string;
  ageTypeLabel: string;
  price: number;
}

// All assignments for one flight
interface FlightPassengerSelection {
  flightId: string;
  direction: "aller" | "retour";
  assignments: PassengerSeatAssignment[];
  totalPrice: number;
}

// Complete reservation selections
interface ReservationSelections {
  flights: FlightPassengerSelection[];
  transfers: FlightPassengerSelection[];
}
```

## State Management

`usePassengerSelections` hook manages:
- `selections`: Current flight/transfer assignments
- `updateFlightSelection`: Add/update flight assignment
- `updateTransferSelection`: Add/update transfer assignment
- `getPassengersAssignedToOtherFlights`: Prevents double-booking

## Age Eligibility Logic

```typescript
// Passenger eligible if:
// 1. Type matches price type (adult/child/baby)
// 2. Age within price range (for children/babies)
isPassengerEligibleForPrice(passenger, price): boolean
```

## UI Behavior

- Click flight row → Opens inline selection panel below row
- Price cells are clickable → Highlights selected price
- Passenger checkboxes → Enabled only if eligible for selected price
- Confirmed selections → Green checkmark + total price in row actions
- Passengers assigned elsewhere → Filtered out from available list

## File Structure

```
components/Reservation/
├── FlightSearchBlock.tsx       # Search form
├── FlightSearchResults.tsx     # Results table
├── flightSearchResultsUtils.ts # Data conversion helpers
├── PassengerSelectionPanel.tsx # Selection UI
└── ReservationRowActions.tsx   # Row action buttons

hooks/
├── usePassengerSelections.ts   # Selection state management
└── useQuote.ts                 # Quote creation with selections

types/reservation/
├── passengerSelection.ts       # All types + helpers
└── flightSearch.ts             # Search types (FlightSeatPrice)
```

## Integration Points

- `ReservationForm` orchestrates all components
- `createQuote()` accepts `passengerSelections` to generate quote
- `OrganigrammeTable` receives `renderExpandedContent` for inline panel

---

## Seat Summary (Récapitulatif des Places)

### Purpose

Displays a visual summary of all passenger seat assignments in the `ClientForm`. Shows flights and transfers with assigned passengers, prices, and highlights unassigned passengers.

### Architecture

```
ClientForm.tsx
    │
    ├── useSeatSummary(selections, passengers)  ← Hook transforms data
    │       │
    │       └── Returns SeatSummaryData
    │
    └── SeatAssignmentCard                      ← Reusable display component
            │
            └── Shows flight/transfer info + passenger list
```

### Data Flow

```typescript
// 1. Raw selections from usePassengerSelections
ReservationSelections {
  flights: FlightPassengerSelection[]
  transfers: FlightPassengerSelection[]
}

// 2. Transformed by useSeatSummary hook
SeatSummaryData {
  flights: TransformedSelection[]      // With passenger labels
  transfers: TransformedSelection[]    // With passenger labels
  unassigned: PassengerInfo[]          // Passengers not yet assigned
  hasSelections: boolean               // Quick check for rendering
}
```

### New Types

```typescript
// Extended assignment with display label
interface TransformedAssignment extends PassengerSeatAssignment {
  passengerLabel: string;  // e.g., "Jean Dupont" or "Adulte 1"
}

// Flight info for display
interface FlightInfoSummary {
  departureCity: string;
  arrivalCity: string;
  departureDate: string;
}

// Complete selection with display data
interface TransformedSelection {
  flightId: string;
  direction: "aller" | "retour";
  totalPrice: number;
  flightInfo: FlightInfoSummary;
  assignments: TransformedAssignment[];
}

// Hook return type
interface SeatSummaryData {
  flights: TransformedSelection[];
  transfers: TransformedSelection[];
  unassigned: PassengerInfo[];
  hasSelections: boolean;
}
```

### Key Files

| File | Role |
|------|------|
| `hooks/useSeatSummary.ts` | Transforms raw selections into display-ready data |
| `components/Reservation/SeatAssignmentCard.tsx` | Renders a single flight/transfer card |
| `types/reservation/passengerSelection.ts` | Type definitions + `PASSENGER_TYPE_LABELS` constant |

### useSeatSummary Hook

```typescript
const seatSummaryData = useSeatSummary(passengerSelections, passengerInfoList);

// Returns:
// - flights: Transformed flight selections with passenger labels
// - transfers: Transformed transfer selections with passenger labels
// - unassigned: Passengers not assigned to any flight/transfer
// - hasSelections: true if any selections exist
```

### SeatAssignmentCard Component

```tsx
<SeatAssignmentCard
  selection={selection}    // TransformedSelection
  type="flight"            // "flight" | "transfer"
/>
```

Features:
- Shows departure → arrival cities
- Shows departure date formatted
- Shows direction badge (Aller/Retour)
- Shows total price
- Lists all assigned passengers with:
  - Icon (User for adult/child, Baby for baby)
  - Name or generic label
  - Seat class / category
  - Individual price

### Visual Indicators

| Element | Flight | Transfer |
|---------|--------|----------|
| Icon | Plane (blue) | Bus (green) |
| Direction | Flipped plane for "retour" | Same |
| Label | None | "Transfert" badge |

### Usage in ClientForm

```tsx
// In ClientForm.tsx
const seatSummaryData = useSeatSummary(passengerSelections, passengerInfoList);

return (
  <>
    {/* ... other form fields ... */}

    {seatSummaryData.hasSelections && (
      <div className="flex gap-3 flex-wrap">
        {seatSummaryData.flights.map((selection) => (
          <SeatAssignmentCard key={selection.flightId} selection={selection} type="flight" />
        ))}
        {seatSummaryData.transfers.map((selection) => (
          <SeatAssignmentCard key={selection.flightId} selection={selection} type="transfer" />
        ))}
        {seatSummaryData.unassigned.length > 0 && (
          <div>Non assignés: {seatSummaryData.unassigned.map(p => p.label).join(", ")}</div>
        )}
      </div>
    )}
  </>
);
```

### Constants

```typescript
// Centralized passenger type labels
export const PASSENGER_TYPE_LABELS = {
  adult: "Adulte",
  child: "Enfant",
  baby: "Bébé",
} as const;

export type PassengerType = keyof typeof PASSENGER_TYPE_LABELS;
```
