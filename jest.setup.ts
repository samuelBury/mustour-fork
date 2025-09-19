import '@testing-library/jest-dom';

// Setup TextEncoder/TextDecoder for Node environment
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
}

// Setup Request/Response for Node environment
if (typeof global.Request === 'undefined') {
  global.Request = class Request {
    constructor(public url: string, public init?: RequestInit) {}
  } as any;
}

if (typeof global.Response === 'undefined') {
  global.Response = class Response {
    constructor(public body?: any, public init?: ResponseInit) {}
    ok = true;
    status = 200;
    json = async () => this.body;
  } as any;
}

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    };
  },
  usePathname() {
    return "";
  },
  useSearchParams() {
    return new URLSearchParams();
  },
}));

// Mock window.matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
} as any;

// Mock repository modules
jest.mock("@/repository/room-availability/queries", () => ({
  getAvailableRoomTypesByHosting: jest.fn(),
  getRoomAvailabilitiesByPeriodAndType: jest.fn(),
  getRoomAvailabilitiesByPricingDate: jest.fn(),
  checkRoomAvailabilityExists: jest.fn(),
  getRoomAvailabilitiesByPeriod: jest.fn(),
  getRoomAvailabilitiesBySubPeriod: jest.fn(),
}));

jest.mock("@/repository/room-availability/mutations", () => ({
  bulkUpdateRoomAvailabilities: jest.fn(),
  createRoomAvailability: jest.fn(),
  updateRoomAvailability: jest.fn(),
  deleteRoomAvailability: jest.fn(),
}));

// Mock Prisma Client
jest.mock("@/lib/database/db", () => ({
  db: {
    roomAvailability: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      count: jest.fn(),
      upsert: jest.fn(),
    },
    roomType: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    pricingDate: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      upsert: jest.fn(),
    },
    roomPrice: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      upsert: jest.fn(),
    },
    $transaction: jest.fn((callback: any) => {
      const mockDb = {
        roomAvailability: {
          findMany: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
          deleteMany: jest.fn(),
          upsert: jest.fn(),
        },
        roomType: {
          findMany: jest.fn(),
        },
        pricingDate: {
          findFirst: jest.fn(),
          create: jest.fn(),
          upsert: jest.fn(),
        },
        roomPrice: {
          findMany: jest.fn(),
          create: jest.fn(),
          createMany: jest.fn(),
          update: jest.fn(),
          deleteMany: jest.fn(),
          upsert: jest.fn(),
        },
      };
      return Promise.resolve(callback(mockDb));
    }),
    reservation: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    client: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    temporaryClient: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    trip: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
  },
}));

// Mock Lucia auth
jest.mock("@/lib/lucia", () => ({
  validateSession: jest.fn(),
  getCurrentUser: jest.fn(),
  protectRoute: jest.fn(),
}));

jest.mock("@/lib/lucia/getServerSession", () => ({
  getServerSession: jest.fn(),
}));

// Mock services
jest.mock("@/services/reservation/reservation.service", () => ({
  reservationService: {
    createReservation: jest.fn(),
    updateReservation: jest.fn(),
    deleteReservation: jest.fn(),
    getReservationById: jest.fn(),
    getReservations: jest.fn(),
    searchClients: jest.fn(),
    searchTrips: jest.fn(),
    getLatestTrips: jest.fn(),
  },
}));