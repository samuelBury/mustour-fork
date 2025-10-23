import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { db } from "@/lib/database/db";
import CompanySheet from "@/components/CompanySheet";
import { formatDate } from "@/utils/date";

interface PageProps {
  params: Promise<{
    id: string;
    locale: string;
  }>;
}

export default async function CompanyDetailPage({ params }: PageProps) {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  const { id } = await params;

  // Récupérer la société avec toutes ses relations
  const company = await db.company.findFirst({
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

  if (!company) {
    redirect("/dashboard/companies");
  }

  // Transformer les données pour le format attendu par CompanySheet
  const companyData = {
    ...company,
    // Convertir Decimal en number
    documents: company.documents?.map((doc) => ({
      id: doc.id,
      name: doc.fileName,
      size: doc.fileSize,
      type: doc.mimeType,
      url: doc.fileUrl,
    })),
    capital: company.capital ? company.capital.toNumber() : undefined,
    // Transformer employeeCompanies pour inclure les données de l'employé à plat
    employeeCompanies: company.employeeCompanies.map((ec) => ({
      ...ec,
      ...ec.employee,
      position: ec.position,
      department: ec.department,
      startDate: ec.startDate,
      endDate: ec.endDate,
      isActive: ec.isActive,
      birthDate: formatDate(ec.employee.birthDate, "yyyy-MM-dd"),
      documents: ec.employee.documents?.map((doc) => ({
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

  console.log(company.employeeCompanies);

  return (
    <div className="p-4">
      <CompanySheet companyData={companyData} userRole={user.role} />
    </div>
  );
}
