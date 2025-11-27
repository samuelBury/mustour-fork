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
