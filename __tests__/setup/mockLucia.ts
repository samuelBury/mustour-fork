// Mock pour @/lib/lucia dans les tests
jest.mock("@/lib/lucia", () => ({
  validateSession: jest.fn().mockResolvedValue({
    user: {
      id: "mock-user-id",
      email: "mock@example.com",
      organizationId: "mock-org-id",
    },
    session: {
      id: "mock-session-id",
    },
  }),
  lucia: {
    validateSession: jest.fn(),
  },
}));

export {};
