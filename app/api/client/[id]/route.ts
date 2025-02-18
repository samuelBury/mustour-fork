import { errors } from "@/app/constants/client";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { checkClientExists } from "@/lib/request";
import { LinkedClientFormData, SecondaryAddress } from "@/types/client";
import { logger } from "@/utils/logger";
import { Client } from "@prisma/client";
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
    const existingClient = await db.client.findFirst({
      where: {
        firstName: input.firstName,
        lastName: input.lastName,
        address: input.address,
        postalCode: input.postalCode,
        city: input.city,
        country: input.country,
        NOT: {
          id,
        },
      },
    });

    if (existingClient) {
      return NextResponse.json(
        { code: errors.CLIENT_ALREADY_EXISTS.code },
        { status: 409 }
      );
    }

    const result:
      | {
          code: string;
          client: Client | null;
          error: number;
        }
      | Client = await db.$transaction(async (prisma) => {
      const client = await prisma.client.findUnique({
        where: { id },
      });

      if (!client) {
        return {
          code: errors.CLIENT_NOT_FOUND.code,
          client: null,
          error: 404,
        };
      }

      const { secondaryAddressesToDelete } = input;

      if (secondaryAddressesToDelete) {
        await prisma.secondaryAddress.deleteMany({
          where: { id: { in: secondaryAddressesToDelete } },
        });
      }

      let existingLinkedClients: Client | null = null;

      const linkedClientsResults = await Promise.all(
        input.linkedClients.map(async (linkedClient: LinkedClientFormData) => {
          //TODO verifier ce qu'on fait si il existe deja un client principal avec les mêmes informations
          // const existingClient = await prisma.client.findFirst({
          //   where: {
          //     firstName: linkedClient.firstName,
          //     lastName: linkedClient.lastName,
          //     address: linkedClient.address,
          //     postalCode: linkedClient.postalCode,
          //     city: linkedClient.city,
          //     country: linkedClient.country,
          //   },
          //   include: {
          //     payers: {
          //       where: {
          //         isActive: true,
          //       },
          //     },
          //   },
          // });
          // console.log("existingClient", existingClient);
          return await prisma.client.upsert({
            where: {
              firstName_lastName_address_postalCode_city_country: {
                firstName: linkedClient.firstName,
                lastName: linkedClient.lastName,
                address: linkedClient.address,
                postalCode: linkedClient.postalCode,
                city: linkedClient.city,
                country: linkedClient.country,
              },
            },
            update: {
              firstName: linkedClient.firstName,
              lastName: linkedClient.lastName,
              civility: linkedClient.civility,
              birthDate: linkedClient.birthDate
                ? new Date(linkedClient.birthDate)
                : undefined,
              birthPlace: linkedClient.birthPlace,
              nationality: linkedClient.nationality,
              profession: linkedClient.profession,
              address: linkedClient.address,
              postalCode: linkedClient.postalCode,
              city: linkedClient.city,
              country: linkedClient.country,
              phone: linkedClient.phone,
              homePhone: linkedClient.homePhone,
              officePhone: linkedClient.officePhone,
              email: linkedClient.email,
            },
            create: {
              reference: `CLI${Date.now()}`,
              firstName: linkedClient.firstName,
              lastName: linkedClient.lastName,
              civility: linkedClient.civility,
              birthDate: linkedClient.birthDate
                ? new Date(linkedClient.birthDate)
                : undefined,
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
              homePhone: linkedClient.homePhone,
              officePhone: linkedClient.officePhone,
              email: linkedClient.email,
            },
          });
        })
      );

      if (existingLinkedClients) {
        return {
          code: errors.ADJOINT_CLIENT_ALREADY_EXISTS.code,
          client: existingLinkedClients,
          error: 409,
        };
      }

      const updatedClient = await prisma.client.update({
        where: { id },
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          civility: input.civility,
          birthDate: input.birthDate ? new Date(input.birthDate) : undefined,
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
          homePhone: input.homePhone,
          officePhone: input.officePhone,
          email: input.email,
        },
      });

      if (input.secondaryAddresses.length > 0) {
        await Promise.all(
          input.secondaryAddresses.map((addr: SecondaryAddress) => {
            if (addr.dbId) {
              return prisma.secondaryAddress.update({
                where: { id: addr.dbId },
                data: {
                  address: addr.address,
                  postalCode: addr.postalCode,
                  city: addr.city,
                  country: addr.country,
                  email: addr.email,
                  phone: addr.phone,
                  fax: addr.fax,
                  officePhone: addr.officePhone,
                },
              });
            } else {
              return prisma.secondaryAddress.create({
                data: {
                  clientId: client.id,
                  address: addr.address,
                  postalCode: addr.postalCode,
                  city: addr.city,
                  country: addr.country,
                  email: addr.email,
                  phone: addr.phone,
                  fax: addr.fax,
                  officePhone: addr.officePhone,
                },
              });
            }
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

    console.log("updatedClient", result);

    if ("error" in result) {
      return NextResponse.json(result, { status: result.error });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.log("error updating client", error);

    // its due to a prisma error with nextjs 15 and react 19
    if (error instanceof Error) {
      console.log("Error: ", error.stack);
    }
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
