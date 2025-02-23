import { errors } from "@/app/constants/client";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { LinkedClientFormData, SecondaryAddress } from "@/types/client";
import { logger } from "@/utils/logger";
import { NextResponse } from "next/server";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { user } = await validateSession();

  if (!user) {
    return NextResponse.json(
      { code: errors.UNAUTHORIZED.code },
      { status: 401 }
    );
  }

  const input = await request.json();

  try {
    const result = await db.$transaction(async (prisma) => {
      const client = await prisma.client.findUnique({
        where: { id },
      });

      if (!client) {
        return NextResponse.json(
          { code: errors.CLIENT_NOT_FOUND.code },
          { status: 404 }
        );
      }

      const { secondaryAddressesToDelete } = input;

      if (secondaryAddressesToDelete) {
        await prisma.secondaryAddress.deleteMany({
          where: { id: { in: secondaryAddressesToDelete } },
        });
      }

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

      const updatedClient = await prisma.client.update({
        where: { id },
        data: {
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

      if (input.secondaryAddresses.length > 0) {
        await Promise.all(
          input.secondaryAddresses.map((addr: SecondaryAddress) => {
            return prisma.secondaryAddress.upsert({
              where: {
                id: addr.dbId,
              },
              create: {
                clientId: client.id,
                address: addr.address,
                postalCode: addr.postalCode,
                city: addr.city,
                country: addr.country,
                email: addr.email,
                phone: addr.phone,
                fax: addr.fax,
              },
              update: {
                address: addr.address,
                postalCode: addr.postalCode,
                city: addr.city,
                country: addr.country,
                email: addr.email,
                phone: addr.phone,
                fax: addr.fax,
              },
            });
          })
        );
      }

      // Enfin, créer les liens avec les IDs des clients liés
      if (input.linkedClients.length > 0) {
        await Promise.all(
          linkedClientsResults.map((linkedClient, index) =>
            prisma.payerLink.upsert({
              where: {
                payerId_clientId: {
                  payerId: client.id,
                  clientId: linkedClient.id,
                },
              },
              create: {
                payerId: client.id,
                clientId: linkedClient.id,
                relationship: input.linkedClients[index].relationship,
                isActive: input.linkedClients[index].isActive ?? true,
                startDate: new Date(),
              },
              update: {
                relationship: input.linkedClients[index].relationship,
                isActive: input.linkedClients[index].isActive ?? true,
              },
            })
          )
        );
      }

      return updatedClient;
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    logger({
      message: "Error updating client",
      context: error,
    }).error();

    return NextResponse.json(
      { code: errors.SERVER_ERROR.code },
      { status: 500 }
    );
  }
}
