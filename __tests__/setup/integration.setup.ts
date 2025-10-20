// Setup pour les tests d'intégration (utilisent la vraie DB)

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

// Mock Lucia auth pour les tests d'intégration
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

// Global cleanup - fermer la connexion Prisma après tous les tests
afterAll(async () => {
  const { db } = await import("@/lib/database/db");
  await db.$disconnect();
});

export {};
