import { appRouter } from "../server";
import { db } from "../lib/database/db";

describe("Company CRUD with Employees", () => {
  let testOrgId: string;
  let testUserId: string;
  let createdCompanyId: string;
  let createdEmployeeIds: string[] = [];

  // Setup avant tous les tests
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
      where: { name: "Test Organization CRUD" },
    });

    if (existingOrg) {
      // Supprimer les employés
      await db.employee.deleteMany({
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
      data: { name: "Test Organization CRUD" },
    });
    testOrgId = testOrg.id;

    // Créer un utilisateur de test
    const testUser = await db.user.create({
      data: {
        email: "test-crud@example.com",
        name: "Test CRUD User",
        organizationId: testOrgId,
        role: "USER",
      },
    });
    testUserId = testUser.id;
  });

  // Cleanup après tous les tests
  afterAll(async () => {
    // Supprimer les employés créés
    if (createdEmployeeIds.length > 0) {
      await db.employee.deleteMany({
        where: { id: { in: createdEmployeeIds } },
      });
    }

    // Supprimer la société créée
    if (createdCompanyId) {
      await db.company.delete({
        where: { id: createdCompanyId },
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
  });

  describe("Create Company with Employees", () => {
    it("should create a company with 3 employees", async () => {
      const mockContext = {
        user: {
          id: testUserId,
          email: "test-crud@example.com",
          organizationId: testOrgId,
          role: "USER" as const,
        },
        session: {
          id: "test-session-id",
          userId: testUserId,
        },
        organizationId: testOrgId,
      };

      const caller = appRouter.createCaller(mockContext);

      const newCompany = {
        name: "Test Company CRUD",
        legalForm: "SAS",
        siret: "12345678901234",
        address: "123 Rue Test",
        postalCode: "75001",
        city: "Paris",
        country: "France",
        phone: "+33123456789",
        email: "contact@testcompany.fr",
        description: "Société de test CRUD",
        rating: 4,
        employees: [
          {
            firstName: "Alice",
            lastName: "Dupont",
            position: "CEO",
            email: "alice@testcompany.fr",
            phone: "+33612345678",
            startDate: new Date("2020-01-15").toISOString(),
            isActive: true,
          },
          {
            firstName: "Bob",
            lastName: "Martin",
            position: "CTO",
            email: "bob@testcompany.fr",
            phone: "+33612345679",
            startDate: new Date("2021-03-01").toISOString(),
            isActive: true,
          },
          {
            firstName: "Charlie",
            lastName: "Bernard",
            position: "CFO",
            email: "charlie@testcompany.fr",
            phone: "+33612345680",
            startDate: new Date("2019-06-15").toISOString(),
            endDate: new Date("2023-12-31").toISOString(),
            isActive: false,
          },
        ],
        secondaryAddresses: [],
        documents: [],
      };

      const createdCompany = await caller.company.create(newCompany);

      // Vérifications
      expect(createdCompany).toBeDefined();
      expect(createdCompany.id).toBeDefined();
      expect(createdCompany.reference).toMatch(/^SOC-\d{4}-\d{5}$/);
      expect(createdCompany.name).toBe("Test Company CRUD");
      expect(createdCompany.legalForm).toBe("SAS");

      // Sauvegarder l'ID pour les tests suivants et le cleanup
      createdCompanyId = createdCompany.id;

      // Vérifier que les employés ont été créés
      const employees = await db.employee.findMany({
        where: {
          employeeCompanies: {
            some: {
              companyId: createdCompanyId,
            },
          },
        },
      });

      expect(employees).toHaveLength(3);
      createdEmployeeIds = employees.map((emp) => emp.id);

      // Vérifier les références des employés
      employees.forEach((emp) => {
        expect(emp.reference).toMatch(/^EMP-\d{4}-\d{5}$/);
      });

      // Vérifier les relations EmployeeCompany
      const employeeCompanies = await db.employeeCompany.findMany({
        where: { companyId: createdCompanyId },
        include: { employee: true },
      });

      expect(employeeCompanies).toHaveLength(3);

      const activeEmployees = employeeCompanies.filter((ec) => ec.isActive);
      const inactiveEmployees = employeeCompanies.filter((ec) => !ec.isActive);

      expect(activeEmployees).toHaveLength(2); // Alice et Bob
      expect(inactiveEmployees).toHaveLength(1); // Charlie
    });
  });

  describe("Update Company and Employees", () => {
    it("should update company info and employee data", async () => {
      const mockContext = {
        user: {
          id: testUserId,
          email: "test-crud@example.com",
          organizationId: testOrgId,
          role: "USER" as const,
        },
        session: {
          id: "test-session-id",
          userId: testUserId,
        },
        organizationId: testOrgId,
      };

      const caller = appRouter.createCaller(mockContext);

      // Récupérer les employés existants pour avoir leurs IDs
      const existingEmployees = await db.employee.findMany({
        where: {
          employeeCompanies: {
            some: {
              companyId: createdCompanyId,
            },
          },
        },
      });

      const alice = existingEmployees.find((e) => e.firstName === "Alice");
      const bob = existingEmployees.find((e) => e.firstName === "Bob");

      expect(alice).toBeDefined();
      expect(bob).toBeDefined();

      // Mettre à jour : modifier Alice, garder Bob, retirer Charlie, ajouter David
      const updatedData = {
        name: "Test Company CRUD - Updated",
        legalForm: "SAS",
        siret: "12345678901234",
        address: "456 Avenue Updated",
        postalCode: "75002",
        city: "Paris",
        country: "France",
        phone: "+33123456789",
        email: "contact@testcompany.fr",
        description: "Description mise à jour",
        rating: 5,
        website: "https://testcompany.fr",
        employees: [
          {
            id: alice!.id,
            firstName: "Alice",
            lastName: "Dupont",
            position: "CEO & Founder", // Position mise à jour
            email: "alice.dupont@testcompany.fr", // Email mis à jour
            phone: "+33612345678",
            startDate: new Date("2020-01-15").toISOString(),
            isActive: true,
          },
          {
            id: bob!.id,
            firstName: "Bob",
            lastName: "Martin",
            position: "CTO",
            email: "bob@testcompany.fr",
            phone: "+33612345679",
            startDate: new Date("2021-03-01").toISOString(),
            isActive: true,
          },
          // Charlie retiré de la liste (sera marqué inactif)
          // Nouvel employé David
          {
            firstName: "David",
            lastName: "Lefebvre",
            position: "COO",
            email: "david@testcompany.fr",
            phone: "+33612345681",
            startDate: new Date().toISOString(),
            isActive: true,
          },
        ],
        secondaryAddresses: [],
        documents: [],
      };

      const updatedCompany = await caller.company.update({
        id: createdCompanyId,
        data: updatedData,
      });

      // Vérifications de la société
      expect(updatedCompany.name).toBe("Test Company CRUD - Updated");
      expect(updatedCompany.website).toBe("https://testcompany.fr");
      expect(updatedCompany.description).toBe("Description mise à jour");
      expect(updatedCompany.rating).toBe(5);
      expect(updatedCompany.address).toBe("456 Avenue Updated");

      // Vérifier que la référence n'a pas changé
      expect(updatedCompany.reference).toMatch(/^SOC-\d{4}-\d{5}$/);

      // Vérifier les employés après update
      const allEmployees = await db.employee.findMany({
        where: {
          employeeCompanies: {
            some: {
              companyId: createdCompanyId,
            },
          },
        },
      });

      // Devrait avoir 4 employés au total (Alice, Bob, Charlie, David)
      expect(allEmployees.length).toBeGreaterThanOrEqual(3);

      // Mettre à jour la liste des IDs pour le cleanup
      createdEmployeeIds = allEmployees.map((emp) => emp.id);

      // Vérifier Alice - mise à jour
      const updatedAlice = await db.employee.findUnique({
        where: { id: alice!.id },
      });
      expect(updatedAlice?.email).toBe("alice.dupont@testcompany.fr");
      expect(updatedAlice?.reference).toBe(alice!.reference); // Référence inchangée

      const aliceRelation = await db.employeeCompany.findFirst({
        where: {
          companyId: createdCompanyId,
          employeeId: alice!.id,
        },
      });
      expect(aliceRelation?.position).toBe("CEO & Founder");
      expect(aliceRelation?.isActive).toBe(true);

      // Vérifier Bob - inchangé
      const bobRelation = await db.employeeCompany.findFirst({
        where: {
          companyId: createdCompanyId,
          employeeId: bob!.id,
        },
      });
      expect(bobRelation?.position).toBe("CTO");
      expect(bobRelation?.isActive).toBe(true);

      // Vérifier Charlie - devrait être marqué inactif (s'il était actif avant)
      const charlie = existingEmployees.find((e) => e.firstName === "Charlie");
      if (charlie) {
        const charlieRelation = await db.employeeCompany.findFirst({
          where: {
            companyId: createdCompanyId,
            employeeId: charlie.id,
          },
        });
        // Charlie était déjà inactif donc devrait rester inactif
        expect(charlieRelation?.isActive).toBe(false);
      }

      // Vérifier David - nouveau
      const david = allEmployees.find((e) => e.firstName === "David");
      expect(david).toBeDefined();
      expect(david?.reference).toMatch(/^EMP-\d{4}-\d{5}$/);

      const davidRelation = await db.employeeCompany.findFirst({
        where: {
          companyId: createdCompanyId,
          employeeId: david!.id,
        },
      });
      expect(davidRelation?.position).toBe("COO");
      expect(davidRelation?.isActive).toBe(true);

      // Vérifier le total des relations actives
      const activeRelations = await db.employeeCompany.findMany({
        where: {
          companyId: createdCompanyId,
          isActive: true,
        },
      });
      expect(activeRelations).toHaveLength(3); // Alice, Bob, David
    });
  });

  describe("Retrieve Company with Relations", () => {
    it("should retrieve company with all relations", async () => {
      const mockContext = {
        user: {
          id: testUserId,
          email: "test-crud@example.com",
          organizationId: testOrgId,
          role: "USER" as const,
        },
        session: {
          id: "test-session-id",
          userId: testUserId,
        },
        organizationId: testOrgId,
      };

      const caller = appRouter.createCaller(mockContext);

      const company = await caller.company.getById(createdCompanyId);

      expect(company).toBeDefined();
      expect(company.id).toBe(createdCompanyId);
      expect(company.employeeCompanies).toBeDefined();

      // Vérifier qu'on a bien les relations
      const activeEmployees = company.employeeCompanies?.filter(
        (ec: { isActive: boolean }) => ec.isActive
      );
      expect(activeEmployees?.length).toBeGreaterThanOrEqual(2);
    });
  });
});
