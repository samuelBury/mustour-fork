"use server";
import { lucia, validateSession } from "@/lib/lucia";
import { cookies } from "next/headers";
import { generateCodeVerifier, generateState } from "arctic";
import { facebook, github, google } from "@/lib/lucia/oauth";
import { logger } from "@/utils/logger";
import { checkAndRenewQuotas } from "./quotas";
import { db } from "@/lib/database/db";
import {
  SignInSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from "@/types";
import { z } from "zod";
import bcrypt from "bcrypt";
import { verifyRecaptcha } from "@/utils/recaptcha";
import jwt from "jsonwebtoken";
import { sendEmail } from "@/lib/brevoEmail";

export const signOut = async () => {
  try {
    const { session } = await validateSession();

    if (!session) {
      return {
        error: "Unauthorized",
      };
    }

    await lucia.invalidateSession(session.id);

    const sessionCookie = lucia.createBlankSessionCookie();

    (await cookies()).set(
      sessionCookie.name,
      sessionCookie.value,
      sessionCookie.attributes
    );
  } catch (error: any) {
    logger({
      message: "Failed to sign out",
      context: error,
    }).error();
    return {
      error: error?.message,
    };
  }
};

export const createGoogleAuthorizationURL = async () => {
  try {
    const state = generateState();
    const codeVerifier = generateCodeVerifier();

    (await cookies()).set("codeVerifier", codeVerifier, {
      httpOnly: true,
    });

    (await cookies()).set("state", state, {
      httpOnly: true,
    });

    const authorizationURL = await google.createAuthorizationURL(
      state,
      codeVerifier,
      {
        scopes: ["email", "profile"],
      }
    );

    return {
      success: true,
      data: authorizationURL.toString(),
    };
  } catch (error: any) {
    logger({
      message: "Failed to create Google authorization URL",
      context: error,
    }).error();
    return {
      error: error?.message,
    };
  }
};

export const createGithubAuthorizationURL = async () => {
  try {
    const state = generateState();

    (await cookies()).set("state", state, {
      httpOnly: true,
    });

    const authorizationURL = await github.createAuthorizationURL(state, {
      scopes: ["user:email"],
    });

    return {
      success: true,
      data: authorizationURL.toString(),
    };
  } catch (error: any) {
    logger({
      message: "Failed to create Github authorization URL",
      context: error,
    }).error();
    return {
      error: error?.message,
    };
  }
};

export const createFacebookAuthorizationURL = async () => {
  try {
    const state = generateState();

    const authorizationURL = await facebook.createAuthorizationURL(state, {
      scopes: ["email", "public_profile"],
    });

    return {
      success: true,
      data: authorizationURL.toString(),
    };
  } catch (error: any) {
    logger({
      message: "Failed to create Facebook authorization URL",
      context: error,
    }).error();
    return {
      error: error?.message,
    };
  }
};

export async function updateSessionCookie() {
  const sessionId =
    (await cookies()).get(lucia.sessionCookieName)?.value ?? null;

  if (sessionId) {
    const { session, user } = await lucia.validateSession(sessionId);
    if (session) {
      try {
        await checkAndRenewQuotas(user.id);
      } catch (e) {
        logger({
          message: "error On checkAndRenewQuotas",
          context: user,
        }).error();
      }

      if (session.fresh) {
        const sessionCookie = lucia.createSessionCookie(session.id);
        (await cookies()).set(
          sessionCookie.name,
          sessionCookie.value,
          sessionCookie.attributes
        );
      }
    } else {
      const sessionCookie = lucia.createBlankSessionCookie();
      (await cookies()).set(
        sessionCookie.name,
        sessionCookie.value,
        sessionCookie.attributes
      );
    }
  }
}

export const signIn = async (values: z.infer<typeof SignInSchema>) => {
  try {
    SignInSchema.parse(values);

    const isVerified = await verifyRecaptcha();
    if (!isVerified) {
      return {
        success: false,
        message: "reCAPTCHA verification failed",
        data: null,
      };
    }

    const user = await db.user.findUnique({
      where: { email: values.email },
    });

    if (!user || !user.passwordHash) {
      return {
        success: false,
        message: "Email ou mot de passe incorrect",
        data: null,
      };
    }

    const passwordMatch = await bcrypt.compare(
      values.password,
      user.passwordHash
    );
    if (!passwordMatch) {
      return {
        success: false,
        message: "Email ou mot de passe incorrect",
        data: null,
      };
    }

    const session = await lucia.createSession(user.id, {
      expiresIn: 60 * 60 * 24 * 30,
    });

    const sessionCookie = lucia.createSessionCookie(session.id);

    (await cookies()).set(
      sessionCookie.name,
      sessionCookie.value,
      sessionCookie.attributes
    );

    return {
      success: true,
      message: "Connexion réussie",
      data: null,
    };
  } catch (error: any) {
    logger({
      message: "Failed to sign in",
      context: error,
    }).error();
    return {
      success: false,
      message: error?.message,
      data: null,
    };
  }
};

export const sendPasswordResetLink = async (
  values: z.infer<typeof ForgotPasswordSchema>
) => {
  try {
    ForgotPasswordSchema.parse(values);

    const isVerified = await verifyRecaptcha();
    if (!isVerified) {
      return {
        success: false,
        message: "reCAPTCHA verification failed",
        data: null,
      };
    }

    const user = await db.user.findUnique({
      where: { email: values.email },
    });

    console.log("User found:", user);

    if (!user) {
      // Pour des raisons de sécurité, ne pas révéler si l'utilisateur existe ou non
      return {
        success: true,
        message:
          "Si votre email est enregistré, vous recevrez un lien pour réinitialiser votre mot de passe",
        data: null,
      };
    }

    // Générer un token de réinitialisation de mot de passe
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      expiresIn: "1h",
    });

    // Construire l'URL de réinitialisation
    const resetUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/reset-password?token=${token}`;
    // Envoyer l'email
    const emailSended = await sendEmail({
      to: user.email,
      subject: "Réinitialisation de mot de passe",
      html: `<div>Cliquez sur ce lien pour réinitialiser votre mot de passe : <a href="${resetUrl}">Réinitialiser le mot de passe</a>. Ce lien expire dans 1 heure.</div>`,
    });

    if (
      !emailSended.response.statusCode ||
      emailSended.response.statusCode >= 400
    ) {
      return {
        success: false,
        message: "Erreur lors de l'envoi de l'email de réinitialisation",
        data: null,
      };
    }

    return {
      success: true,
      message:
        "Si votre email est enregistré, vous recevrez un lien pour réinitialiser votre mot de passe",
      data: null,
    };
  } catch (error: any) {
    logger({
      message: "Failed to send password reset link",
      context: error,
    }).error();
    return {
      success: false,
      message: error?.message,
      data: null,
    };
  }
};

export const resetPassword = async (
  values: z.infer<typeof ResetPasswordSchema> & { token: string }
) => {
  try {
    const { password, token } = values;

    // Vérifier et décoder le token
    let decoded: { userId: string };
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
        userId: string;
      };
    } catch (error) {
      return {
        success: false,
        message: "Le lien de réinitialisation est invalide ou a expiré",
        data: null,
      };
    }

    // Rechercher l'utilisateur
    const user = await db.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      return {
        success: false,
        message: "Utilisateur introuvable",
        data: null,
      };
    }

    // Hacher le nouveau mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Mettre à jour le mot de passe de l'utilisateur
    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
      },
    });

    return {
      success: true,
      message: "Votre mot de passe a été réinitialisé avec succès",
      data: null,
    };
  } catch (error: any) {
    logger({
      message: "Failed to reset password",
      context: error,
    }).error();
    return {
      success: false,
      message: error?.message,
      data: null,
    };
  }
};
