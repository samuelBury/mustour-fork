"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Button from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SignInSchema } from "../types";
import { signIn } from "@/actions/auth.actions";
import { toast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import SignUpGoogle from "./Buttons/SIgnUpGoogle";
import SignUpGithub from "./Buttons/SignUpGithub";
import SignUpFacebook from "./Buttons/SignUpFacebook";
import env from "@/lib/env";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { createGoogleAuthorizationURL } from "@/actions/auth.actions";
import { createFacebookAuthorizationURL } from "@/actions/auth.actions";
import { createGithubAuthorizationURL } from "@/actions/auth.actions";
import { logger } from "@/utils/logger";
import Link from "next/link";

export function SignForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const t = useTranslations("SignForm");

  const form = useForm<z.infer<typeof SignInSchema>>({
    resolver: zodResolver(SignInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  async function onSubmit(values: z.infer<typeof SignInSchema>) {
    setIsLoading(true);
    try {
      let token: string | undefined;
      if (env.NEXT_PUBLIC_GOOGLE_RECAPTCHA_KEY) {
        token = await new Promise<string>((resolve) => {
          if (typeof window !== "undefined" && window.grecaptcha) {
            window.grecaptcha.ready(() => {
              window.grecaptcha
                .execute(env.NEXT_PUBLIC_GOOGLE_RECAPTCHA_KEY, {
                  action: "login",
                })
                .then(resolve);
            });
          } else {
            logger({
              message: "reCAPTCHA is not loaded",
            }).error();
            resolve("");
          }
        });

        if (!token) {
          toast({
            variant: "destructive",
            description: "Erreur lors de la connexion",
          });
          return;
        }

        const recaptchaResponse = await fetch("/api/verify-recaptcha", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const recaptchaData = await recaptchaResponse.json();

        if (!recaptchaData.success) {
          toast({
            variant: "destructive",
            description: "Erreur lors de la connexion",
          });
          return;
        }
      }

      const res = await signIn(values);

      if (!res.success) {
        toast({
          variant: "destructive",
          description: res.message || "Erreur lors de la connexion",
          status: "error",
        });
      } else if (res.success) {
        toast({
          variant: "default",
          description: "Connexion réussie",
          status: "success",
        });

        router.push("/");
      }
    } catch (error) {
      logger({
        message: "Error during sign in",
        context: error,
      }).error();
      toast({
        variant: "destructive",
        description: "Erreur lors de la connexion",
        status: "error",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const onGoogleSignInClicked = async () => {
    console.debug("Google sign in clicked");
    const res = await createGoogleAuthorizationURL();
    if (res.error) {
      toast({
        variant: "destructive",
        description: res.error,
      });
    } else if (res.success) {
      window.location.href = res.data;
    }
  };

  const onFacebookSignInClicked = async () => {
    console.debug("Facebook sign in clicked");
    const res = await createFacebookAuthorizationURL();
    if (res.error) {
      toast({
        variant: "destructive",
        description: res.error,
      });
    } else if (res.success) {
      window.location.href = res.data;
    }
  };

  const onGithubSignInClicked = async () => {
    console.debug("github sign in clicked");
    const res = await createGithubAuthorizationURL();
    if (res.error) {
      toast({
        variant: "destructive",
        description: res.error,
      });
    } else if (res.success) {
      window.location.href = res.data;
    }
  };

  return (
    <>
      {env.NEXT_PUBLIC_GOOGLE_AUTH === "true" && (
        <div className="w-full flex item-center justify-center">
          <SignUpGoogle onClick={onGoogleSignInClicked} />
        </div>
      )}

      {env.NEXT_PUBLIC_GITHUB_AUTH === "true" && (
        <div className="w-full flex item-center justify-center">
          <SignUpGithub onClick={onGithubSignInClicked} />
        </div>
      )}

      {env.NEXT_PUBLIC_FACEBOOK_AUTH === "true" && (
        <div className="w-full flex item-center justify-center">
          <SignUpFacebook onClick={onFacebookSignInClicked} />
        </div>
      )}

      <div className="mb-8 flex items-center justify-center">
        <span className="hidden h-[1px] w-full max-w-[70px] bg-body-color/50 sm:block"></span>
        <p className="w-full px-5 text-center text-base font-medium text-body-color">
          {t("orSignInWithEmail")}
        </p>
        <span className="hidden h-[1px] w-full max-w-[70px] bg-body-color/50 sm:block"></span>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="Email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel>Mot de passe</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Mot de passe"
                      {...field}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
                      onClick={togglePasswordVisibility}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end mt-2">
            <Link
              href="/forgot-password"
              className="text-sm text-blue-600 hover:underline dark:text-blue-400"
            >
              Mot de passe oublié ?
            </Link>
          </div>
          <div className="mb-6 mt-6">
            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Chargement...
                </>
              ) : (
                "Connexion"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}
