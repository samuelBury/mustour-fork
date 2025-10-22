import { appRouter } from "../server";
import { db } from "../lib/database/db";

describe("Company with Employees", () => {
  let testOrgId: string;
  let testUserId: string;
  let createdCompanyId: string;
  let createdEmployeeIds: string[] = [];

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
      where: { name: "Test Organization Employees" },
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
      data: { name: "Test Organization Employees" },
    });
    testOrgId = testOrg.id;

    // Créer un utilisateur de test
    const testUser = await db.user.create({
      data: {
        email: "test-employees@example.com",
        name: "Test Employees User",
        organizationId: testOrgId,
        role: "USER",
      },
    });
    testUserId = testUser.id;
  });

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

  const mockContext = () => ({
    user: {
      id: testUserId,
      email: "test-employees@example.com",
      organizationId: testOrgId,
      role: "USER" as const,
    },
    session: {
      id: "test-session-id",
      userId: testUserId,
    },
    organizationId: testOrgId,
  });

  it("should create a company with employees", async () => {
    const caller = appRouter.createCaller(mockContext());

    const newCompanyWithEmployees = {
      name: "Test Entreprise SARL",
      legalForm: "SARL",
      siret: "98765432109876",
      address: "456 Avenue des Affaires",
      postalCode: "69002",
      city: "Lyon",
      country: "France",
      phone: "+33472345678",
      email: "contact@testentreprise.fr",
      description: "Une entreprise de test avec des employés",
      rating: 5,
      employees: [
        {
          firstName: "Marie",
          lastName: "Dupont",
          position: "Directrice Générale",
          email: "marie.dupont@testentreprise.fr",
          phone: "+33612345678",
          startDate: new Date("2020-01-01").toISOString(),
          isActive: true,
        },
        {
          firstName: "Jean",
          lastName: "Martin",
          position: "Directeur Commercial",
          email: "jean.martin@testentreprise.fr",
          phone: "+33612345679",
          startDate: new Date("2021-06-15").toISOString(),
          isActive: true,
        },
        {
          firstName: "Sophie",
          lastName: "Bernard",
          position: "Responsable RH",
          email: "sophie.bernard@testentreprise.fr",
          phone: "+33612345680",
          startDate: new Date("2019-03-01").toISOString(),
          endDate: new Date("2023-12-31").toISOString(),
          isActive: false,
        },
      ],
      secondaryAddresses: [],
      documents: [],
    };

    const createdCompany = await caller.company.create(newCompanyWithEmployees);

    expect(createdCompany).toBeDefined();
    expect(createdCompany.reference).toMatch(/^SOC-\d{4}-\d{5}$/);
    expect(createdCompany.name).toBe("Test Entreprise SARL");

    createdCompanyId = createdCompany.id;
  });

  it("should retrieve company with employees", async () => {
    const caller = appRouter.createCaller(mockContext());

    const fetchedCompany = await caller.company.getById(createdCompanyId);

    expect(fetchedCompany).toBeDefined();
    expect(fetchedCompany.id).toBe(createdCompanyId);
    expect(fetchedCompany.name).toBe("Test Entreprise SARL");
    expect(fetchedCompany.employeeCompanies).toBeDefined();
    expect(fetchedCompany.employeeCompanies?.length).toBe(3);
  });

  it("should verify employees were created correctly", async () => {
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

    // Vérifier les références
    employees.forEach((emp) => {
      expect(emp.reference).toMatch(/^EMP-\d{4}-\d{5}$/);
    });

    // Vérifier les noms
    const employeeNames = employees.map((e) => e.firstName);
    expect(employeeNames).toContain("Marie");
    expect(employeeNames).toContain("Jean");
    expect(employeeNames).toContain("Sophie");
  });

  it("should verify employee-company relations", async () => {
    const employeeCompanies = await db.employeeCompany.findMany({
      where: { companyId: createdCompanyId },
      include: { employee: true },
    });

    expect(employeeCompanies).toHaveLength(3);

    // Vérifier les employés actifs
    const activeEmployees = employeeCompanies.filter((ec) => ec.isActive);
    expect(activeEmployees).toHaveLength(2); // Marie et Jean

    // Vérifier les employés inactifs
    const inactiveEmployees = employeeCompanies.filter((ec) => !ec.isActive);
    expect(inactiveEmployees).toHaveLength(1); // Sophie

    // Vérifier les positions
    const marie = employeeCompanies.find(
      (ec) => ec.employee.firstName === "Marie"
    );
    expect(marie?.position).toBe("Directrice Générale");
    expect(marie?.isActive).toBe(true);

    const sophie = employeeCompanies.find(
      (ec) => ec.employee.firstName === "Sophie"
    );
    expect(sophie?.position).toBe("Responsable RH");
    expect(sophie?.isActive).toBe(false);
    expect(sophie?.endDate).toBeDefined();
  });

  it("should update company and add a new employee", async () => {
    const caller = appRouter.createCaller(mockContext());

    // Récupérer les employés existants
    const existingEmployees = await db.employee.findMany({
      where: {
        employeeCompanies: {
          some: {
            companyId: createdCompanyId,
          },
        },
      },
    });

    const updatedEmployees = [
      {
        id: existingEmployees.find((e) => e.firstName === "Marie")?.id,
        firstName: "Marie",
        lastName: "Dupont",
        position: "Directrice Générale",
        email: "marie.dupont@testentreprise.fr",
        phone: "+33612345678",
        startDate: new Date("2020-01-01").toISOString(),
        isActive: true,
      },
      {
        id: existingEmployees.find((e) => e.firstName === "Jean")?.id,
        firstName: "Jean",
        lastName: "Martin",
        position: "Directeur Commercial",
        email: "jean.martin@testentreprise.fr",
        phone: "+33612345679",
        startDate: new Date("2021-06-15").toISOString(),
        isActive: true,
      },
      {
        id: existingEmployees.find((e) => e.firstName === "Sophie")?.id,
        firstName: "Sophie",
        lastName: "Bernard",
        position: "Responsable RH",
        email: "sophie.bernard@testentreprise.fr",
        phone: "+33612345680",
        startDate: new Date("2019-03-01").toISOString(),
        endDate: new Date("2023-12-31").toISOString(),
        isActive: false,
      },
      // Nouvel employé
      {
        firstName: "Pierre",
        lastName: "Lefebvre",
        position: "Développeur Senior",
        email: "pierre.lefebvre@testentreprise.fr",
        phone: "+33612345681",
        startDate: new Date().toISOString(),
        isActive: true,
      },
    ];

    const updatedCompany = await caller.company.update({
      id: createdCompanyId,
      data: {
        name: "Test Entreprise SARL",
        legalForm: "SARL",
        siret: "98765432109876",
        address: "456 Avenue des Affaires",
        postalCode: "69002",
        city: "Lyon",
        country: "France",
        phone: "+33472345678",
        email: "contact@testentreprise.fr",
        description: "Une entreprise de test avec des employés",
        rating: 5,
        employees: updatedEmployees,
        secondaryAddresses: [],
        documents: [],
      },
    });

    expect(updatedCompany).toBeDefined();

    // Vérifier le nombre total d'employés
    const allEmployees = await db.employee.findMany({
      where: {
        employeeCompanies: {
          some: {
            companyId: createdCompanyId,
          },
        },
      },
    });

    expect(allEmployees.length).toBe(4); // Marie, Jean, Sophie, Pierre
    createdEmployeeIds = allEmployees.map((emp) => emp.id);

    // Vérifier le nouvel employé
    const pierre = allEmployees.find((e) => e.firstName === "Pierre");
    expect(pierre).toBeDefined();
    expect(pierre?.reference).toMatch(/^EMP-\d{4}-\d{5}$/);
  });
});
