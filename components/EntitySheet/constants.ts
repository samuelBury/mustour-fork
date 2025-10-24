export const SECTION_IDS = {
  PERSONAL: "personal",
  COMPANY_INFO: "companyInfo",
  SUPPLIER_INFO: "supplierInfo",

  CONTACT: "contact",
  HEADQUARTERS: "headquarters",

  SECONDARY_ADDRESSES: "secondaryAddresses",
  RESPONSIBLE: "responsible",
  COMMERCIAL: "commercial",
  LINKED_CLIENTS: "linkedClients",
  CONTACT_PERSONS: "contactPersons",
  PAYMENT_TERMS: "paymentTerms",
  CERTIFICATIONS: "certifications",
  LINKED_EMPLOYEES: "linkedEmployees",
} as const;

export type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS];

export const PERSONAL_LAYOUT_SECTIONS: SectionId[] = [
  SECTION_IDS.PERSONAL,
  SECTION_IDS.COMPANY_INFO,
  SECTION_IDS.SUPPLIER_INFO,
];

export const CONTACT_LAYOUT_SECTIONS: SectionId[] = [
  SECTION_IDS.CONTACT,
  SECTION_IDS.HEADQUARTERS,
];

export const SECTIONS_WITH_ADD_BUTTON: SectionId[] = [
  SECTION_IDS.SECONDARY_ADDRESSES,
  SECTION_IDS.LINKED_CLIENTS,
  SECTION_IDS.CONTACT_PERSONS,
  SECTION_IDS.CERTIFICATIONS,
];

export const SECTIONS_WITHOUT_TITLE: SectionId[] = [
  SECTION_IDS.PERSONAL,
  SECTION_IDS.COMPANY_INFO,
  SECTION_IDS.SUPPLIER_INFO,
];

export const PERSONAL_FIELDS_COL1 = [
  "category", // Pour supplier - affiché en premier
  "civility",
  "lastName",
  "birthDate",
  "nationality",
  "legalForm",
  "name",
  "country",
  "capital",
] as const;

export const PERSONAL_FIELDS_COL2_START = [
  "rating",
  "firstName",
  "vatNumber",
  "siret",
  "apeCode",
] as const;

export const PERSONAL_FIELDS_COL2_END = ["profession"] as const;

export const PERSONAL_FIELDS_COL3 = ["info", "company", "description"] as const;

export const COMPANY_FIELDS_ROW1 = [
  "address",
  "postalCode",
  "city",
  "country",
] as const;

export const SPECIAL_FIELDS = {
  BIRTH_PLACE: "birthPlace",
  BIRTH_DATE: "birthDate",
  AGE: "age",
  RATING: "rating",
} as const;
