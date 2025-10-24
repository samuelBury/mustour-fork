import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { db } from "@/lib/database/db";
import SupplierSheet from "@/components/SupplierSheet";
import { formatDate } from "@/utils/date";
import { Document } from "@prisma/client";

interface PageProps {
  params: Promise<{
    id: string;
    locale: string;
  }>;
}

export default async function SupplierDetailPage({ params }: PageProps) {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  const { id } = await params;

  // Récupérer le fournisseur avec toutes ses relations
  const supplier = await db.supplier.findFirst({
    where: {
      id,
      organizationId: user.organizationId,
    },
    include: {
      documents: true,
      secondaryAddresses: true,
      employeeCompanies: {
        include: {
          employee: {
            include: {
              documents: true,
            },
          },
        },
      },
      commercialActions: {
        orderBy: {
          date: "desc",
        },
        take: 10,
      },
    },
  });

  if (!supplier) {
    redirect("/dashboard/suppliers");
  }

  // Transformer les données pour le format attendu par SupplierSheet
  const supplierData = {
    ...supplier,
    // Convertir Decimal en number
    documents: supplier.documents?.map((doc) => ({
      id: doc.id,
      name: doc.fileName,
      size: doc.fileSize,
      type: doc.mimeType,
      url: doc.fileUrl,
    })),
    capital: supplier.capital ? supplier.capital.toNumber() : undefined,
    // Transformer employeeCompanies pour inclure les données de l'employé à plat
    employeeCompanies: supplier.employeeCompanies.map((ec) => ({
      ...ec,
      ...ec.employee,
      position: ec.position,
      department: ec.department,
      startDate: ec.startDate,
      endDate: ec.endDate,
      isActive: ec.isActive,
      isResponsable: ec.isResponsable,
      birthDate: formatDate(ec.employee.birthDate, "yyyy-MM-dd"),
      documents: ec.employee.documents?.map((doc: Document) => ({
        id: doc.id,
        name: doc.fileName,
        size: doc.fileSize,
        type: doc.mimeType,
        url: doc.fileUrl,
      })),
      isPrimaryContact:
        ec.position === "Directeur Général" || ec.position === "CEO",
    })),
  };

  return (
    <div className="p-4">
      <SupplierSheet supplierData={supplierData} userRole={user.role} />
    </div>
  );
}
