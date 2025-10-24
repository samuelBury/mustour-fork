"use client";

import EntitySheet from "@/components/EntitySheet";
import { supplierConfig } from "@/components/EntitySheet/configs/supplierConfig";
import { SupplierFormData } from "@/types/supplier";

interface SupplierSheetProps {
  supplierData?: SupplierFormData;
  userRole?: string;
}

/**
 * SupplierSheet - Wrapper component for supplier management
 * Utilizes the generic EntitySheet with supplier-specific configuration
 */
export default function SupplierSheet({ supplierData, userRole }: SupplierSheetProps) {
  return (
    <EntitySheet
      config={supplierConfig}
      entityData={supplierData}
      userRole={userRole}
    />
  );
}