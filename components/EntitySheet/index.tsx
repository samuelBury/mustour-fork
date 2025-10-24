"use client";

import { EntitySheetProps, SectionConfig } from "./configs/types";
import { useEntityForm } from "./hooks/useEntityForm";
import EntityTop from "./sections/EntityTop";
import { getEntityTopConfig } from "./configs/entityTopConfig";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import { Modal } from "@/components/ui/Modal";
import { Plus } from "lucide-react";
import { useState } from "react";
import { ClientAndDBData } from "@/types/client";

// Import dynamic sections
import DynamicSection from "./sections/DynamicSection";
import { LinkedEntitiesList } from "./sections/LinkedEntitiesList";
import { ResponsibleBlock } from "./sections/ResponsibleBlock";

// Import existing sections (fallback for complex sections)
import { SecondaryAddresses } from "../ClientSheet/SecondaryAddresses";
import Commercial from "../ClientSheet/Commercial";

// Import configurations
import { linkedClientsConfig } from "./configs/linkedClientsConfig";
import { linkedEmployeesConfig } from "./configs/linkedEmployeesConfig";
import { linkedSupplierEmployeesConfig } from "./configs/linkedSupplierEmployeesConfig";

// Import theme utilities
import { getEntityTheme, getSectionColor } from "./configs/themes";

const EntitySheet = ({ config, entityData, userRole }: EntitySheetProps) => {
  const [linkedClientsModalOpen, setLinkedClientsModalOpen] = useState(false);
  const [linkedEmployeesModalOpen, setLinkedEmployeesModalOpen] =
    useState(false);

  // Récupère le thème de l'entité (utilise le thème par défaut si non défini dans config)
  const theme = config.theme || getEntityTheme(config.entityType);

  const topConfig = getEntityTopConfig(config.entityType);
  const {
    register,
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    errors,
    isSubmitting,
    onSubmit,
    photo,
    setPhoto,
    error,
    success,
    setError,
    setSuccess,
    secondaryAddresses,
    onDeleteDocument,
    onDeleteSecondaryAddress,
  } = useEntityForm({ config, entityData });

  // Map section ID to component
  const renderSection = (section: SectionConfig) => {
    // Pour les sections avec champs définis, utiliser le rendu dynamique
    if (section.fields && section.fields.length > 0) {
      return (
        <DynamicSection
          section={section}
          register={register}
          control={control}
          errors={errors}
          watch={watch}
          setValue={setValue}
          photo={photo}
          setPhoto={setPhoto}
          config={config}
          onDeleteDocument={onDeleteDocument}
          theme={theme}
        />
      );
    }

    // Sections spéciales qui gardent leurs composants existants
    switch (section.id) {
      case "secondaryAddresses":
        return (
          <SecondaryAddresses
            register={register}
            errors={errors}
            control={control}
            getValues={getValues}
            secondaryAddresses={secondaryAddresses.fields}
            removeSecondaryAddress={secondaryAddresses.remove}
            onDelete={onDeleteSecondaryAddress}
          />
        );

      case "linkedClients":
        if (config.entityType === "client") {
          return (
            <LinkedEntitiesList
              control={control}
              errors={errors}
              setValue={setValue}
              config={linkedClientsConfig}
              currentEntityId={entityData?.id as string | undefined}
              onDeleteDocument={onDeleteDocument}
              userRole={userRole}
              isModalOpen={linkedClientsModalOpen}
              setIsModalOpen={setLinkedClientsModalOpen}
              removeEntity={(id: string, index: number) => {
                const linkedClients = getValues("linkedClients");
                linkedClients[index].isActive = false;
                setValue("linkedClients", linkedClients);
              }}
              companies={[]}
            />
          );
        }
        return null;

      case "linkedEmployees":
        // Utiliser la bonne configuration selon le type d'entité
        const employeesConfig =
          config.entityType === "supplier"
            ? linkedSupplierEmployeesConfig
            : linkedEmployeesConfig;

        return (
          <LinkedEntitiesList
            control={control}
            errors={errors}
            setValue={setValue}
            config={employeesConfig}
            currentEntityId={entityData?.id as string | undefined}
            onDeleteDocument={onDeleteDocument}
            userRole={userRole}
            isModalOpen={linkedEmployeesModalOpen}
            setIsModalOpen={setLinkedEmployeesModalOpen}
            removeEntity={(id: string, index: number) => {
              const employees = getValues("employeeCompanies");
              employees[index].isActive = false;
              setValue("employeeCompanies", employees);
            }}
            companies={[]}
          />
        );

      case "responsible":
        return (
          <ResponsibleBlock
            control={control}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
            onDeleteDocument={onDeleteDocument}
            entityType={config.entityType}
            theme={theme}
          />
        );

      case "commercial":
        return <Commercial {...(entityData as ClientAndDBData)} />;

      case "contactPersons":
      case "paymentTerms":
      case "certifications":
        // Placeholder for future implementation
        return (
          <div className="p-4 bg-gray-50 rounded">
            <p className="text-gray-500">
              Section {section.title} - À implémenter
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="w-full flex-wrap flex gap-4">
      <EntityTop entity={entityData} config={topConfig} />
      <form
        onSubmit={handleSubmit(onSubmit, (errors) => {
          console.log("Form errors:", errors);
        })}
        className="flex flex-col justify-end w-full p-6 gap-6"
      >
        {/* Render sections based on configuration */}
        {config.sections.map((section) => {
          const content = renderSection(section);

          // Some sections are rendered without BlockTitle wrapper
          if (
            ["personal", "companyInfo", "supplierInfo"].includes(section.id)
          ) {
            return <div key={section.id}>{content}</div>;
          }

          return (
            <BlockTitle
              key={section.id}
              color={getSectionColor(section.id, theme)}
              classNames={section.className || { title: "text-white" }}
              title={section.title}
              defaultFolded={section.defaultFolded}
              forceCanBeFolded={
                section.id === "secondaryAddresses" &&
                secondaryAddresses.fields.length > 0
              }
              actionButton={
                (section.id === "secondaryAddresses" ||
                  section.id === "linkedClients" ||
                  section.id === "contactPersons" ||
                  section.id === "linkedEmployees" ||
                  section.id === "certifications") && (
                  <Button
                    type="button"
                    variant="transparent"
                    size="md"
                    icon={Plus}
                    className="w-fit"
                    onClick={() => {
                      if (section.id === "secondaryAddresses") {
                        secondaryAddresses.append({
                          address: "",
                          postalCode: "",
                          city: "",
                          country: "",
                          phone: "",
                          email: "",
                          fax: "",
                        });
                      } else if (section.id === "linkedClients") {
                        setLinkedClientsModalOpen(true);
                      } else if (section.id === "linkedEmployees") {
                        setLinkedEmployeesModalOpen(true);
                      }
                      // Handle other dynamic sections
                    }}
                  />
                )
              }
            >
              {content}
            </BlockTitle>
          );
        })}

        {/* Submit button */}
        <Button
          type="submit"
          variant="primary"
          size="md"
          className={`ml-auto text-white px-6 transition-colors ${
            isSubmitting ? "opacity-50" : ""
          } hover:opacity-90`}
          style={{
            backgroundColor: theme.submit,
          }}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Enregistrement en cours..." : "Enregistrer"}
        </Button>
      </form>

      {/* Success Modal */}
      {success && (
        <Modal isOpen={true} onClose={() => setSuccess(false)} title="Succès">
          <div className="text-green-500">
            {config.messages?.success ||
              `${config.entityLabel} enregistré(e) avec succès`}
          </div>
        </Modal>
      )}

      {/* Error Modal */}
      {error && (
        <Modal isOpen={true} onClose={() => setError(null)} title="Erreur">
          <div className="text-red-500">{error}</div>
        </Modal>
      )}
    </div>
  );
};

export default EntitySheet;
