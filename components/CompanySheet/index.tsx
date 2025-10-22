"use client";

import EntitySheet from "@/components/EntitySheet";
import { companyConfig } from "@/components/EntitySheet/configs/companyConfig";
import { CompanyFormData } from "@/types/company";

interface CompanySheetProps {
  companyData?: CompanyFormData;
  userRole?: string;
}

/**
 * CompanySheet - Wrapper component for company management
 * Utilizes the generic EntitySheet with company-specific configuration
 */
export default function CompanySheet({ companyData, userRole }: CompanySheetProps) {
  return (
    <EntitySheet
      config={companyConfig}
      entityData={companyData}
      userRole={userRole}
    />
  );
}