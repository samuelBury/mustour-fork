import { appRouter } from "../server";
import { db } from "../lib/database/db";

describe("Company Basic Operations", () => {
  let testOrgId: string;
  let testUserId: string;
  let createdCompanyIds: string[] = [];

  beforeAll(async () => {
    // Nettoyer les données de test existantes
    const existingOrg = await db.organization.findFirst({
      where: { name: "Test Organization Basic" },
    });

    if (existingOrg) {
      // Supprimer toutes les sociétés de cette org
      await db.company.deleteMany({
        where: { organizationId: existingOrg.id },
      });
      await db.user.deleteMany({
        where: { organizationId: existingOrg.id },
      });
      await db.organization.delete({
        where: { id: existingOrg.id },
      });
    }

    // Créer une nouvelle organisation de test
    const testOrg = await db.organization.create({
      data: { name: "Test Organization Basic" },
    });
    testOrgId = testOrg.id;

    // Créer un utilisateur de test
    const testUser = await db.user.create({
      data: {
        email: "test-basic@example.com",
        name: "Test Basic User",
        organizationId: testOrgId,
        role: "USER",
      },
    });
    testUserId = testUser.id;
  });

  afterAll(async () => {
    // Supprimer toutes les sociétés créées
    if (createdCompanyIds.length > 0) {
      await db.company.deleteMany({
        where: { id: { in: createdCompanyIds } },
      });
    }

    // Supprimer l'utilisateur de test
    if (testUserId) {
      await db.user.delete({
        where: { id: testUserId },
      });
    }

    // Supprimer l'organisation de test
    if (testOrgId) {
      await db.organization.delete({
        where: { id: testOrgId },
      });
    }
  });

  const mockContext = () => ({
    user: {
      id: testUserId,
      email: "test-basic@example.com",
      organizationId: testOrgId,
      role: "USER" as const,
    },
    session: {
      id: "test-session-id",
      userId: testUserId,
    },
    organizationId: testOrgId,
  });

  it("should create a company", async () => {
    const caller = appRouter.createCaller(mockContext());

    const newCompany = {
      name: "Test Company SAS",
      legalForm: "SAS",
      siret: "12345678901234",
      address: "123 Rue de Test",
      postalCode: "75001",
      city: "Paris",
      country: "France",
      phone: "+33123456789",
      email: "contact@testcompany.fr",
      description: "Une société de test créée via tRPC",
      rating: 4,
      employees: [],
      secondaryAddresses: [],
      documents: [],
    };

    const createdCompany = await caller.company.create(newCompany);

    expect(createdCompany).toBeDefined();
    expect(createdCompany.id).toBeDefined();
    expect(createdCompany.reference).toMatch(/^SOC-\d{4}-\d{5}$/);
    expect(createdCompany.name).toBe("Test Company SAS");

    createdCompanyIds.push(createdCompany.id);
  });

  it("should get company by ID", async () => {
    const caller = appRouter.createCaller(mockContext());

    expect(createdCompanyIds.length).toBeGreaterThan(0);
    const companyId = createdCompanyIds[0];

    const fetchedCompany = await caller.company.getById(companyId);

    expect(fetchedCompany).toBeDefined();
    expect(fetchedCompany.id).toBe(companyId);
    expect(fetchedCompany.reference).toMatch(/^SOC-\d{4}-\d{5}$/);
    expect(fetchedCompany.name).toBe("Test Company SAS");
  });

  it("should search companies", async () => {
    const caller = appRouter.createCaller(mockContext());

    const companies = await caller.company.search({
      query: "Test",
    });

    expect(companies).toBeDefined();
    expect(Array.isArray(companies)).toBe(true);
    expect(companies.length).toBeGreaterThan(0);
  });

  it("should update company", async () => {
    const caller = appRouter.createCaller(mockContext());

    expect(createdCompanyIds.length).toBeGreaterThan(0);
    const companyId = createdCompanyIds[0];

    const updatedCompany = await caller.company.update({
      id: companyId,
      data: {
        name: "Test Company SAS",
        legalForm: "SAS",
        siret: "12345678901234",
        address: "123 Rue de Test",
        postalCode: "75001",
        city: "Paris",
        country: "France",
        phone: "+33123456789",
        email: "contact@testcompany.fr",
        description: "Description mise à jour via tRPC",
        website: "https://testcompany.fr",
        rating: 4,
        employees: [],
        secondaryAddresses: [],
        documents: [],
      },
    });

    expect(updatedCompany).toBeDefined();
    expect(updatedCompany.id).toBe(companyId);
    expect(updatedCompany.description).toBe("Description mise à jour via tRPC");
    expect(updatedCompany.website).toBe("https://testcompany.fr");
  });

  it("should get all companies", async () => {
    const caller = appRouter.createCaller(mockContext());

    const allCompanies = await caller.company.getAll();

    expect(allCompanies).toBeDefined();
    expect(Array.isArray(allCompanies)).toBe(true);
    expect(allCompanies.length).toBeGreaterThan(0);
  });
});
