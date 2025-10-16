import { db } from "@/lib/database/db";
import { generateClientReference } from "../reference";
import { entityFactory } from "../entityFactory";

// Mock de la database
jest.mock("@/lib/database/db", () => ({
  db: {
    client: {
      findFirst: jest.fn(),
    },
  },
}));

// Mock de entityFactory
jest.mock("../entityFactory", () => ({
  entityFactory: {
    getReferenceConfig: jest.fn(),
  },
}));

const prismaMock = db as jest.Mocked<typeof db>;
const entityFactoryMock = entityFactory as jest.Mocked<typeof entityFactory>;

describe("generateClientReference", () => {
  const organizationId = "org-123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return default values when no reference settings exist", async () => {
    (entityFactoryMock.getReferenceConfig as jest.Mock).mockResolvedValue(null);

    // Mock: pas de dernier client
    (prismaMock.client.findFirst as jest.Mock).mockResolvedValue(null);

    const result = await generateClientReference({
      organizationId,
      isMainClient: true,
    });

    expect(result).toEqual({
      prefix: "26",
      startNumber: 1,
      year: null,
      fetishNumber: 1,
      familyNumber: 1,
    });

    expect(entityFactoryMock.getReferenceConfig).toHaveBeenCalledWith(
      "client",
      organizationId
    );

    expect(prismaMock.client.findFirst).toHaveBeenCalledWith({
      where: {
        organizationId,
        familyNumber: 1,
      },
      orderBy: {
        startNumber: "desc",
      },
    });
  });

  it("should generate reference for main client with settings", async () => {
    const mockConfig = {
      prefix: "CLI",
      startNumber: 100,
      currentYear: true,
      fetishNumber: 1,
    };

    (entityFactoryMock.getReferenceConfig as jest.Mock).mockResolvedValue(mockConfig);

    const lastMainClient = {
      id: "client-1",
      startNumber: 105,
      familyNumber: 1,
      organizationId,
    };

    (prismaMock.client.findFirst as jest.Mock).mockResolvedValue(lastMainClient);

    const result = await generateClientReference({
      organizationId,
      isMainClient: true,
    });

    expect(result).toEqual({
      prefix: "CLI",
      startNumber: 106,
      year: new Date().getFullYear(),
      fetishNumber: 1,
      familyNumber: 1,
    });

    expect(prismaMock.client.findFirst).toHaveBeenCalledWith({
      where: {
        organizationId,
        familyNumber: 1,
      },
      orderBy: {
        startNumber: "desc",
      },
    });
  });

  it("should generate reference for linked client", async () => {
    const mockConfig = {
      prefix: "CLI",
      startNumber: 100,
      currentYear: false,
      fetishNumber: 5,
    };

    (entityFactoryMock.getReferenceConfig as jest.Mock).mockResolvedValue(mockConfig);

    const mainClientStartNumber = 105;

    const lastLinkedClient = {
      id: "linked-1",
      startNumber: 105,
      familyNumber: 3,
      organizationId,
    };

    (prismaMock.client.findFirst as jest.Mock).mockResolvedValue(lastLinkedClient);

    const result = await generateClientReference({
      organizationId,
      isMainClient: false,
      mainClientStartNumber,
    });

    expect(result).toEqual({
      prefix: "CLI",
      startNumber: 105,
      year: null,
      fetishNumber: 5,
      familyNumber: 4,
    });

    expect(prismaMock.client.findFirst).toHaveBeenCalledWith({
      where: {
        organizationId,
        startNumber: mainClientStartNumber,
        NOT: {
          familyNumber: 1,
        },
      },
      orderBy: {
        familyNumber: "desc",
      },
    });
  });
});
