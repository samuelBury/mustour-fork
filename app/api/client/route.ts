import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { LinkedClientFormData } from "@/types/client";
import { logger } from "@/utils/logger";
import { SecondaryAddress } from "@prisma/client";
import { NextResponse } from "next/server";
import { errors } from "@/app/constants/client";

export async function POST(request: Request) {
  const { user } = await validateSession();
  const input = await request.json();

  if (!user) {
    return NextResponse.json(
      { code: errors.UNAUTHORIZED.code },
      { status: 401 }
    );
  }

  try {
    const result = await db.$transaction(async (prisma) => {
      // Vérifier si le client principal existe déjà
      const existingClient = await prisma.client.findUnique({
        where: {
          firstName_lastName_birthDate: {
            firstName: input.firstName,
            lastName: input.lastName,
            birthDate: new Date(input.birthDate),
          },
        },
      });

      if (existingClient) {
        return NextResponse.json(
          { code: errors.CLIENT_ALREADY_EXISTS.code },
          { status: 400 }
        );
      }

      const client = await prisma.client.create({
        data: {
          reference: `CLI${Date.now()}`,
          firstName: input.firstName,
          lastName: input.lastName,
          civility: input.civility,
          birthDate: new Date(input.birthDate),
          birthPlace: input.birthPlace,
          age: input.age,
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
        },
      });

      const linkedClientsResults = await Promise.all(
        input.linkedClients.map(async (linkedClient: LinkedClientFormData) => {
          return await prisma.client.upsert({
            where: {
              firstName_lastName_birthDate: {
                firstName: linkedClient.firstName,
                lastName: linkedClient.lastName,
                birthDate: new Date(linkedClient.birthDate),
              },
            },
            update: {
              firstName: linkedClient.firstName,
              lastName: linkedClient.lastName,
              civility: linkedClient.civility,
              birthDate: new Date(linkedClient.birthDate),
              birthPlace: linkedClient.birthPlace,
              nationality: linkedClient.nationality,
              profession: linkedClient.profession,
              address: linkedClient.address,
              postalCode: linkedClient.postalCode,
              city: linkedClient.city,
              country: linkedClient.country,
              phone: linkedClient.phone,
              email: linkedClient.email,
            },
            create: {
              reference: `CLI${Date.now()}`,
              firstName: linkedClient.firstName,
              lastName: linkedClient.lastName,
              civility: linkedClient.civility,
              birthDate: new Date(linkedClient.birthDate),
              birthPlace: linkedClient.birthPlace,
              age: linkedClient.age || 0,
              nationality: linkedClient.nationality,
              profession: linkedClient.profession,
              rating: linkedClient.rating || 0,
              address: linkedClient.address,
              postalCode: linkedClient.postalCode,
              city: linkedClient.city,
              country: linkedClient.country,
              phone: linkedClient.phone,
              email: linkedClient.email,
            },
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

      return NextResponse.json(client, { status: 201 });
    });

    return result;
  } catch (error) {
    logger({
      message: "Error creating client",
      context: error,
    }).error();
    return NextResponse.json(
      { code: errors.SERVER_ERROR.code },
      { status: 500 }
    );
  }
}
