import { Lucia } from "lucia";
import adapter from "./prismaAdapter";
import { cookies } from "next/headers";
import { cache } from "react";
import { Role, SessionUser } from "@/types/auth";
import { User } from "@prisma/client";

export const lucia = new Lucia(adapter, {
  sessionCookie: {
    attributes: {
      secure: process.env.NODE_ENV === "production",
    },
  },
  getUserAttributes: (attributes: User) => {
    return {
      email: attributes.email,
      role: attributes.role,
      name: attributes.name,
      id: attributes.id,
      organizationId: attributes.organizationId,
    };
  },
});

export const validateSession = cache(async () => {
  const sessionId =
    (await cookies()).get(lucia.sessionCookieName)?.value ?? null;

  if (!sessionId) {
    return {
      user: null,
      session: null,
    };
  }

  try {
    const result = await lucia.validateSession(sessionId);

    if (result.user) {
      // Récupérer les features de l'utilisateur
      // Note: Nous allons créer ce service après avoir migré la base de données
      const userWithFeatures = {
        ...result.user,
        features: [], // Temporairement vide, sera rempli après la migration
      };

      return {
        user: userWithFeatures,
        session: result.session,
      };
    }

    return {
      user: result.user,
      session: result.session,
    };
  } catch (error) {
    return {
      user: null,
      session: null,
    };
  }
});

export const protectRoute = async (): Promise<{
  status: number;
  body: { message: string };
}> => {
  const { session } = await validateSession();
  if (!session) {
    return {
      status: 401,
      body: { message: "Unauthorized" },
    };
  }
  return {
    status: 200,
    body: { message: "Authorized" },
  };
};

export const getCurrentUser = async (): Promise<SessionUser> => {
  const { user } = await validateSession();
  return user as SessionUser;
};

declare module "lucia" {
  interface Context {
    user: SessionUser;
  }
  interface Register {
    Lucia: typeof lucia;
    DatabaseAttributes: {
      email: string;
      role: Role;
      name?: string;
      organizationId: string;
    };
  }
}
