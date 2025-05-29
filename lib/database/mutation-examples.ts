import { MutationManager } from "./mutation-manager";

const mutationManager = new MutationManager();

export async function exempleUtilisation() {
  try {
    const newClient = await mutationManager.execute({
      tableName: "Client",
      operation: "create",
      data: {
        reference: "CLI-001",
        civility: "M.",
        firstName: "Jean",
        lastName: "Dupont",
        address: "123 rue de la Paix",
        postalCode: "75001",
        city: "Paris",
        country: "France",
        rating: 5,
      },
      options: {
        include: {
          company: true,
          documents: true,
        },
      },
    });

    const updatedClient = await mutationManager.execute({
      tableName: "Client",
      operation: "update",
      where: { id: newClient.id },
      data: {
        email: "jean.dupont@email.com",
        phone: "+33123456789",
      },
    });

    const newCompany = await mutationManager.execute({
      tableName: "Company",
      operation: "create",
      data: {
        name: "Tech Corp",
        logo: "https://example.com/logo.png",
      },
    });

    const upsertedProduct = await mutationManager.execute({
      tableName: "Product",
      operation: "upsert",
      where: {
        name_subscriptionId: {
          name: "Premium Feature",
          subscriptionId: "sub-123",
        },
      },
      create: {
        name: "Premium Feature",
        quota: 100,
        subscription: {
          connect: { id: "sub-123" },
        },
      },
      update: {
        quota: 150,
      },
    });

    const deletedDocument = await mutationManager.execute({
      tableName: "Document",
      operation: "delete",
      where: { id: "doc-123" },
    });

    console.log("Mutations executed successfully");
    return {
      newClient,
      updatedClient,
      newCompany,
      upsertedProduct,
      deletedDocument,
    };
  } catch (error) {
    console.error("Mutation failed:", error);
    throw error;
  }
}

export async function exempleTransaction() {
  try {
    const results = await mutationManager.executeTransaction([
      {
        tableName: "Company",
        operation: "create",
        data: {
          name: "New Company",
        },
      },
      {
        tableName: "Client",
        operation: "create",
        data: {
          reference: "CLI-002",
          civility: "Mme",
          firstName: "Marie",
          lastName: "Martin",
          address: "456 avenue des Champs",
          postalCode: "75008",
          city: "Paris",
          country: "France",
        },
      },
      {
        tableName: "CommercialAction",
        operation: "create",
        data: {
          title: "Premier contact",
          client: {
            connect: { reference: "CLI-002" },
          },
          user: {
            connect: { id: "user-123" },
          },
        },
      },
    ]);

    console.log("Transaction completed successfully");
    return results;
  } catch (error) {
    console.error("Transaction failed:", error);
    throw error;
  }
}
