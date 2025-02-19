import { Role, SessionUser } from "@/types/auth";
import { useSession } from "@/hooks/useSession";
import { ReactNode } from "react";

interface RoleGuardProps {
  children: ReactNode;
  allowedRoles: Role[];
  fallback?: ReactNode;
}

export const RoleGuard = ({
  children,
  allowedRoles,
  fallback = null,
}: RoleGuardProps) => {
  const { user } = useSession() as { user: SessionUser | null };

  if (!user || !allowedRoles.includes(user.role)) {
    return fallback;
  }

  return children;
};
