import { appRouter } from "../server";
import { db } from "../lib/database/db";
import { FirebaseStorageService } from "../lib/storage/FirebaseStorageService";
import * as fs from "fs";
import * as path from "path";

describe("Company Basic Operations", () => {
  let testOrgId: string;
  let testUserId: string;
  let createdCompanyIds: string[] = [];
  let uploadedFileUrls: string[] = [];

  beforeAll(async () => {
    // Nettoyer TOUTES les companies et employés pour éviter les collisions de référence
    // D'abord supprimer toutes les relations
    await db.employeeCompany.deleteMany({});
    await db.document.deleteMany({
      where: {
        OR: [
          { companyId: { not: null } },
          { employeeId: { not: null } }
        ]
      }
    });
    await db.secondaryAddress.deleteMany({
      where: { companyId: { not: null } }
    });
    // Supprimer toutes les companies
    await db.company.deleteMany({});
    // Supprimer TOUS les employés pour éviter les collisions de référence
    await db.employee.deleteMany({});

    // Nettoyer les données de test existantes
    const existingOrg = await db.organization.findFirst({
      where: { name: "Test Organization Basic" },
    });

    if (existingOrg) {
      // Supprimer les employés
      await db.employee.deleteMany({
        where: { organizationId: existingOrg.id },
      });

      // Supprimer les documents restants
      await db.document.deleteMany({
        where: {
          client: { organizationId: existingOrg.id },
        },
      });

      // Supprimer les utilisateurs
      await db.user.deleteMany({
        where: { organizationId: existingOrg.id },
      });

      // Supprimer l'organisation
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
    // Supprimer les fichiers uploadés
    if (uploadedFileUrls.length > 0) {
      const storageService = new FirebaseStorageService();
      await Promise.all(
        uploadedFileUrls.map(async (url) => {
          try {
            await storageService.deleteFile(url);
          } catch (error) {
            console.error(`Failed to delete file ${url}:`, error);
          }
        })
      );
    }

    // Supprimer les relations EmployeeCompany, les documents et les employés avant de supprimer les sociétés
    if (createdCompanyIds.length > 0) {
      // Supprimer les documents des sociétés
      await db.document.deleteMany({
        where: { companyId: { in: createdCompanyIds } },
      });

      // Supprimer les relations EmployeeCompany
      await db.employeeCompany.deleteMany({
        where: { companyId: { in: createdCompanyIds } },
      });

      // Supprimer toutes les sociétés créées
      await db.company.deleteMany({
        where: { id: { in: createdCompanyIds } },
      });
    }

    // Supprimer tous les employés de l'organisation de test
    if (testOrgId) {
      await db.employee.deleteMany({
        where: { organizationId: testOrgId },
      });

      // Supprimer tous les documents de l'organisation
      await db.document.deleteMany({
        where: {
          OR: [
            { companyId: { not: null } },
            { clientId: { not: null } },
            { employeeId: { not: null } },
          ],
        },
      });
    }

    // Supprimer l'utilisateur de test
    if (testUserId) {
      await db.user.delete({
        where: { id: testUserId },
      });
    }

    // Supprimer toutes les companies restantes de l'organisation avant de supprimer l'organisation
    if (testOrgId) {
      await db.company.deleteMany({
        where: { organizationId: testOrgId },
      });

      await db.organization.delete({
        where: { id: testOrgId },
      });
    }

    // Fermer la connexion Prisma pour permettre à Jest de se terminer proprement
    await db.$disconnect();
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

  // Helper function to create a mock file for testing
  const createMockFile = (fileName: string, content: string, mimeType: string): File => {
    const buffer = Buffer.from(content);
    const blob = new Blob([buffer], { type: mimeType });
    return new File([blob], fileName, { type: mimeType });
  };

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

  it("should create a company with logo upload", async () => {
    const caller = appRouter.createCaller(mockContext());

    // Create a mock logo file
    const logoFile = createMockFile("logo.png", "fake-logo-content", "image/png");

    const newCompany = {
      name: "Company with Logo",
      legalForm: "SAS",
      address: "456 Logo Street",
      postalCode: "75002",
      city: "Paris",
      country: "France",
      phone: "+33987654321",
      email: "logo@company.fr",
      rating: 5,
      employees: [],
      secondaryAddresses: [],
      documents: [],
      photoFile: logoFile, // Upload logo
    };

    const createdCompany = await caller.company.create(newCompany);

    expect(createdCompany).toBeDefined();
    expect(createdCompany.id).toBeDefined();
    expect(createdCompany.logo).toBeDefined();
    expect(typeof createdCompany.logo).toBe("string");

    createdCompanyIds.push(createdCompany.id);
    if (createdCompany.logo) {
      uploadedFileUrls.push(createdCompany.logo);
    }
  });

  it("should create a company with documents upload", async () => {
    const caller = appRouter.createCaller(mockContext());

    // Create mock document files
    const doc1 = createMockFile("contract.pdf", "fake-contract-content", "application/pdf");
    const doc2 = createMockFile("invoice.pdf", "fake-invoice-content", "application/pdf");

    const newCompany = {
      name: "Company with Documents",
      legalForm: "SARL",
      address: "789 Documents Blvd",
      postalCode: "75003",
      city: "Paris",
      country: "France",
      rating: 4,
      employees: [],
      secondaryAddresses: [],
      documents: [],
      documentFiles: [doc1, doc2], // Upload documents
    };

    const createdCompany = await caller.company.create(newCompany);

    expect(createdCompany).toBeDefined();
    expect(createdCompany.id).toBeDefined();

    // Check that documents were created
    const documents = await db.document.findMany({
      where: { companyId: createdCompany.id },
    });

    expect(documents.length).toBe(2);
    documents.forEach(doc => {
      expect(doc.fileUrl).toBeDefined();
      uploadedFileUrls.push(doc.fileUrl);
    });

    createdCompanyIds.push(createdCompany.id);
  });

  it("should create a company with employee photo upload", async () => {
    const caller = appRouter.createCaller(mockContext());

    // Create mock employee photo
    const employeePhoto = createMockFile("employee.jpg", "fake-photo-content", "image/jpeg");

    const newCompany = {
      name: "Company with Employee Photo",
      legalForm: "SAS",
      address: "321 Employee St",
      postalCode: "75004",
      city: "Paris",
      country: "France",
      rating: 5,
      employees: [
        {
          firstName: "Jean",
          lastName: "Dupont",
          email: "jean.dupont@company.fr",
          phone: "+33123456789",
          position: "Manager",
          department: "Sales",
          isActive: true,
          photoFile: employeePhoto, // Upload employee photo
        },
      ],
      secondaryAddresses: [],
      documents: [],
    };

    const createdCompany = await caller.company.create(newCompany);

    expect(createdCompany).toBeDefined();
    expect(createdCompany.id).toBeDefined();

    // Check that employee was created with photo
    const employees = await db.employee.findMany({
      where: {
        organizationId: testOrgId,
        employeeCompanies: {
          some: {
            companyId: createdCompany.id,
          },
        },
      },
    });

    expect(employees.length).toBe(1);
    expect(employees[0].photo).toBeDefined();
    expect(typeof employees[0].photo).toBe("string");
    if (employees[0].photo) {
      uploadedFileUrls.push(employees[0].photo);
    }

    createdCompanyIds.push(createdCompany.id);
  });

  it("should update company logo", async () => {
    const caller = appRouter.createCaller(mockContext());

    expect(createdCompanyIds.length).toBeGreaterThan(0);
    const companyId = createdCompanyIds[0];

    // Create a new logo file
    const newLogoFile = createMockFile("new-logo.png", "new-fake-logo-content", "image/png");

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
        description: "Updated with new logo",
        rating: 4,
        employees: [],
        secondaryAddresses: [],
        documents: [],
        photoFile: newLogoFile, // Update logo
      },
    });

    expect(updatedCompany).toBeDefined();
    expect(updatedCompany.logo).toBeDefined();
    expect(typeof updatedCompany.logo).toBe("string");
    if (updatedCompany.logo) {
      uploadedFileUrls.push(updatedCompany.logo);
    }
  });
});
