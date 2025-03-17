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
import { ForgotPasswordSchema } from "../types";
import { sendPasswordResetLink } from "@/actions/auth.actions";
import { toast } from "@/components/ui/use-toast";
import { Loader2 } from "lucide-react";
import { logger } from "@/utils/logger";
import Link from "next/link";

export function ForgotPasswordForm() {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof ForgotPasswordSchema>>({
    resolver: zodResolver(ForgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  async function onSubmit(values: z.infer<typeof ForgotPasswordSchema>) {
    setIsLoading(true);
    try {
      const res = await sendPasswordResetLink(values);

      if (!res.success) {
        toast({
          variant: "destructive",
          description:
            res.message || "Erreur lors de la réinitialisation du mot de passe",
        });
      } else {
        toast({
          variant: "default",
          description: res.message || "Mot de passe réinitialisé avec succès",
        });
        form.reset();
      }
    } catch (error) {
      logger({
        message: "Error during password reset request",
        context: error,
      }).error();
      toast({
        variant: "destructive",
        description: "Erreur lors de la réinitialisation du mot de passe",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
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
          <div className="mb-6 mt-6">
            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Chargement...
                </>
              ) : (
                "Réinitialiser le mot de passe"
              )}
            </Button>
          </div>
          <div className="text-center mt-4">
            <Link
              href="/sign-in"
              className="text-sm text-blue-600 hover:underline dark:text-blue-400"
            >
              Retour à la connexion
            </Link>
          </div>
        </form>
      </Form>
    </>
  );
}
