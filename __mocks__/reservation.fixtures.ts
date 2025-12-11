import { Reservation, Client, TemporaryClient, Trip } from "@prisma/client";

export const mockTrip: Trip = {
  id: "trip-123",
  code: "TRIP2024",
  name: "Summer Trip 2024",
  organizationId: "org-123",
  responsibleName: "John Doe",
  startDate: new Date("2024-07-01"),
  endDate: new Date("2024-07-15"),
  city: "Paris",
  country: "France",
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  responsibleType: "",
  companyName: "",
  currency: "",
  category: "",
  hostingType: "",
  hostingName: "",
  type: "",
  information: "",
  photo: "",
  temporaryProducts: null,
};

export const mockClient: Client = {
  id: "client-123",
  reference: "CLI2024001",
  createdAt: new Date("2024-01-01"),
  civility: "Monsieur",
  firstName: "Jean",
  lastName: "Dupont",
  email: "jean.dupont@example.com",
  phone: "+33612345678",
  birthDate: new Date("1990-01-01"),
  birthPlace: "Paris",
  nationality: "FR",
  profession: "Ingénieur",
  rating: 5,
  info: "Client fidèle",
  companyId: null,
  address: "123 rue de la Paix",
  city: "Paris",
  postalCode: "75001",
  country: "FR",
  homePhone: null,
  officePhone: null,
  photo: null,
  organizationId: "org-123",
  prefix: "CLI",
  startNumber: 1,
  year: 2024,
  fetishNumber: 1,
  familyNumber: 1,
  age: null,
};

export const mockTemporaryClient: TemporaryClient = {
  id: "temp-client-123",
  firstName: "Marie",
  lastName: "Martin",
  email: "marie.martin@example.com",
  phone: "+33687654321",
  createdAt: new Date("2024-01-01"),
};

export const mockReservationWithClient: Reservation = {
  id: "reservation-123",
  tripId: "trip-123",
  clientId: "client-123",
  temporaryClientId: null,
  status: "REQUEST",
  bookingDate: new Date("2024-01-15"),
  totalPrice: null,
  currency: "EUR",
  organizationId: "org-123",
  createdAt: new Date("2024-01-15"),
  updatedAt: new Date("2024-01-15"),
};

export const mockReservationWithTempClient: Reservation = {
  id: "reservation-456",
  tripId: "trip-123",
  clientId: null,
  temporaryClientId: "temp-client-123",
  status: "REQUEST",
  bookingDate: new Date("2024-01-20"),
  totalPrice: null,
  currency: "EUR",
  organizationId: "org-123",
  createdAt: new Date("2024-01-20"),
  updatedAt: new Date("2024-01-20"),
};

export const mockReservationFormData = {
  tripId: "trip-123",
  temporaryClient: {
    firstName: "Test",
    lastName: "User",
    email: "test@example.com",
    phone: "+33600000000",
  },
};

export const mockExtendedReservation = {
  ...mockReservationWithClient,
  trip: mockTrip,
  client: mockClient,
  temporaryClient: null,
  flights: [],
  accommodations: [],
  transfers: [],
  passengers: [], // Passengers are managed via ReservationPassenger table
};

export const mockExtendedReservationWithTempClient = {
  ...mockReservationWithTempClient,
  trip: mockTrip,
  client: null,
  temporaryClient: mockTemporaryClient,
  flights: [],
  accommodations: [],
  transfers: [],
  passengers: [], // Passengers are managed via ReservationPassenger table
};
