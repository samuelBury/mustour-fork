import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { LinkedClientFormData } from "@/types/client";
import { logger } from "@/utils/logger";
import { SecondaryAddress } from "@prisma/client";
import { NextResponse } from "next/server";
import { errors } from "@/app/constants/client";
import { addLinkedClient, checkClientExists } from "@/lib/request";
import { generateClientReference } from "@/lib/reference";

export async function POST(request: Request) {
  const { user: sessionUser } = await validateSession();
  const input = await request.json();

  if (!sessionUser) {
    return NextResponse.json(
      { code: errors.UNAUTHORIZED.code },
      { status: 401 }
    );
  }

  try {
    const user = await db.user.findUnique({
      where: { id: sessionUser.id },
    });

    if (!user?.organizationId) {
      return NextResponse.json(
        { code: "NO_ORGANIZATION", message: "User has no organization" },
        { status: 400 }
      );
    }

    const existingClient = await checkClientExists(input);

    if (existingClient) {
      return NextResponse.json(
        { code: errors.CLIENT_ALREADY_EXISTS.code },
        { status: 409 }
      );
    }

    const result = await db.$transaction(async (prisma) => {
      const mainClientReference = await generateClientReference({
        organizationId: user.organizationId,
        isMainClient: true,
      });

      const client = await prisma.client.create({
        data: {
          ...mainClientReference,
          reference: `CLI${Date.now()}`,
          firstName: input.firstName,
          lastName: input.lastName,
          civility: input.civility,
          birthDate: input.birthDate ? new Date(input.birthDate) : undefined,
          birthPlace: input.birthPlace,
          nationality: input.nationality,
          profession: input.profession,
          rating: input.rating,
          photo: input.photo || "",
          address: input.address,
          postalCode: input.postalCode,
          city: input.city,
          country: input.country,
          phone: input.phone,
          email: input.email,
          organizationId: user.organizationId,
        },
      });

      const linkedClientsResults = await Promise.all(
        input.linkedClients.map(async (linkedClient: LinkedClientFormData) => {
          return await addLinkedClient({
            linkedClient,
            mainClientStartNumber: client.startNumber,
          });
        })
      );

      // Créer les adresses secondaires
      if (input.secondaryAddresses.length > 0) {
        await prisma.secondaryAddress.createMany({
          data: input.secondaryAddresses.map((addr: SecondaryAddress) => ({
            clientId: client.id,
            address: addr.address,
            postalCode: addr.postalCode,
            city: addr.city,
            country: addr.country,
            email: addr.email,
            phone: addr.phone,
            fax: addr.fax,
          })),
        });
      }

      // Enfin, créer les liens avec les IDs des clients liés
      if (input.linkedClients.length > 0) {
        await prisma.payerLink.createMany({
          data: linkedClientsResults.map((linkedClient, index) => ({
            payerId: client.id,
            clientId: linkedClient.id,
            relationship: input.linkedClients[index].relationship,
            isActive: true,
            startDate: new Date(),
          })),
        });
      }

      return client;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    // its due to a prisma error with nextjs 15 and react 19
    if (error instanceof Error) {
      console.log("Error: ", error.stack);
    }

    logger({ message: error.message, context: error }).error();
    return NextResponse.json(
      { code: errors.SERVER_ERROR.code, error: error.message },
      { status: 500 }
    );
  }
}
