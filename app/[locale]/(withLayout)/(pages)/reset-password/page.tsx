import { Metadata } from "next";
import { redirect } from "next/navigation";

import { validateSession } from "@/lib/lucia";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Réinitialisation du mot de passe | MuStour",
  description: "Définissez un nouveau mot de passe",
};

const ResetPasswordPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) => {
  const { user } = await validateSession();

  if (user) {
    return redirect("/");
  }

  const searchParamsAwaited = await searchParams;

  if (!searchParamsAwaited.token) {
    return redirect("/sign-in");
  }

  return (
    <>
      <section className="relative z-10 overflow-hidden pb-16 pt-36 md:pb-20 lg:pb-28 lg:pt-[180px]">
        <div className="container">
          <div className="-mx-4 flex flex-wrap">
            <div className="w-full px-4">
              <div className="shadow-three mx-auto max-w-[500px] rounded bg-white px-6 py-10 dark:bg-dark sm:p-[60px]">
                <h3 className="mb-3 text-center text-2xl font-bold text-black dark:text-white sm:text-3xl">
                  Réinitialisation du mot de passe
                </h3>
                <p className="mb-11 text-center text-base font-medium text-body-color">
                  Définissez un nouveau mot de passe
                </p>

                <ResetPasswordForm token={searchParamsAwaited.token} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default ResetPasswordPage;
