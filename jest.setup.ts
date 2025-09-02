import '@testing-library/jest-dom';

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
  },
}));