// components/Hosting/PricingPeriodForm.tsx
"use client";

import {
  Calendar,
  DollarSign,
  Clock,
  Edit,
  Plus,
  UtensilsCrossed, // Nouvelle icône pour la restauration
  FileText,
} from "lucide-react";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import {
  currencyOptions,
  PricingPeriodFormData,
} from "@/types/hostingPricingPeriod";
import { usePricingPeriodForm } from "@/hooks/hosting/usePricingPeriod";
import SubPricingPeriodForm from "./SubPricingPeriodForm";
import { RestorationForm } from "@/components/Hosting/restauration/RestaurationForm";
import PeriodMultiRoomPricing from "./PeriodMultiRoomPricing";
import PeriodRoomPricingDetails from "./PeriodRoomPricingDetails";
import { useState, useEffect, useRef, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import RoomPricingWithTabs from "@/components/Hosting/pricing/RoomPricingWithTabs";
import { Modal } from "@/components/ui/Modal";
import RestaurantSummary from "@/components/Hosting/RestaurationSummary";
import Image from "@/components/Image/Image";
import { Controller, useForm } from "react-hook-form";
import OverlapConfirmationModal from "./OverlapConfirmationModal";
import { DocumentsModal } from "@/components/Form/DocumentsModal";
import { DocumentData } from "@/types";
import { toast } from "@/components/ui/use-toast";

interface PricingPeriodFormProps {
  pricingPeriod?: PricingPeriodFormData;
  hostingId?: string;
}

// Composant wrapper pour DocumentsModal avec react-hook-form
function PeriodDocumentsModal({
  period,
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  period: PricingPeriodFormData;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    documents: DocumentData[],
    documentsToDelete: string[]
  ) => Promise<void>;
  isSubmitting: boolean;
}) {
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  // Stocker les Files natifs séparément pour préserver leur type
  const [fileMap, setFileMap] = useState<Map<string, File>>(new Map());

  // Utiliser react-hook-form pour gérer les documents
  const {
    setValue,
    watch,
    handleSubmit: handleFormSubmit,
    reset,
  } = useForm<{
    documents: DocumentData[];
  }>({
    defaultValues: {
      documents: period.documents || [],
    },
  });

  // Reset le formulaire quand on change de période
  useEffect(() => {
    reset({
      documents: period.documents || [],
    });
    setDocumentsToDelete([]);
    setFileMap(new Map());
  }, [period.id, reset]);

  // Wrapper pour setValue qui préserve les Files
  const setValueWithFilePreservation = (field: any, value: DocumentData[]) => {
    // Stocker les Files natifs dans la Map
    const newFileMap = new Map(fileMap);
    value.forEach((doc) => {
      if (doc.file && doc.file instanceof File) {
        newFileMap.set(doc.id || "", doc.file);
      }
    });
    setFileMap(newFileMap);

    // Passer les documents au formulaire
    setValue(field, value);
  };

  const handleDeleteDocument = (docId: string) => {
    if (!documentsToDelete.includes(docId)) {
      setDocumentsToDelete((prev) => [...prev, docId]);
    }
    // Supprimer aussi de la Map
    const newFileMap = new Map(fileMap);
    newFileMap.delete(docId);
    setFileMap(newFileMap);
  };

  const handleSubmit = handleFormSubmit(async (data) => {
    // Reconstituer les documents avec les vrais Files
    const documentsWithRealFiles = data.documents.map((doc) => {
      if (doc.id && fileMap.has(doc.id)) {
        return {
          ...doc,
          file: fileMap.get(doc.id),
        };
      }
      return doc;
    });

    console.log("Documents with real files:", documentsWithRealFiles);
    console.log(
      "First doc file check:",
      documentsWithRealFiles[0]?.file instanceof File
    );

    await onSubmit(documentsWithRealFiles, documentsToDelete);
    onClose();
  });

  return (
    <DocumentsModal
      isOpen={isOpen}
      onClose={onClose}
      setValue={setValueWithFilePreservation}
      watch={watch}
      onDeleteDocument={handleDeleteDocument}
      onSubmit={handleSubmit}
      submitLabel="Enregistrer les documents"
      isSubmitting={isSubmitting}
    />
  );
}

export default function PricingPeriodForm({
  pricingPeriod,
  hostingId,
}: PricingPeriodFormProps) {
  const {
    form: {
      register,
      handleSubmit,
      watch,
      control,
      formState: { errors },
      reset,
    },
    pricingPeriods,
    isLoading,
    isSubmitting,
    showForm,
    selectedPeriodId,
    selectedPeriodForSubPeriods,
    cachedSubPeriods,
    updateSubPeriodsCache,
    handleAddNewPeriod,
    handleEditPeriod,
    handleShowSubPeriods,
    onSubmit,
    formatDateRange,
    setShowForm,
    ageTypes,
    overlapModal,
    confirmOverlap,
    closeOverlapModal,
    mutatePeriodsData,
  } = usePricingPeriodForm({ pricingPeriod, hostingId });

  const [
    editingMultiRoomPricingForPeriodId,
    setEditingMultiRoomPricingForPeriodId,
  ] = useState<string | null>(null);

  const [showingPriceDetailsForPeriodId, setShowingPriceDetailsForPeriodId] =
    useState<string | null>(null);

  const [roomPricingModalPeriodId, setRoomPricingModalPeriodId] = useState<
    string | null
  >(null);

  const [restaurationModalPeriodId, setRestorationModalPeriodId] = useState<
    string | null
  >(null);

  const [documentsModalPeriodId, setDocumentsModalPeriodId] = useState<
    string | null
  >(null);

  const [isSubmittingDocuments, setIsSubmittingDocuments] = useState(false);

  // Fonction pour sauvegarder les documents d'une période
  const handleDocumentsSubmit = async (
    periodId: string,
    documents: DocumentData[],
    documentsToDelete: string[]
  ) => {
    setIsSubmittingDocuments(true);
    try {
      const period = pricingPeriods.find((p) => p.id === periodId);
      if (!period) throw new Error("Période non trouvée");

      // Vérifier s'il y a de nouveaux fichiers à uploader
      const hasNewFiles = documents.some(
        (doc) => doc.file && doc.file instanceof File
      );
      if (hasNewFiles) {
        // Utiliser FormData pour envoyer les vrais fichiers
        const formData = new FormData();

        // Séparer les nouveaux documents des existants
        const newDocuments: DocumentData[] = [];
        const existingDocuments: DocumentData[] = [];

        documents.forEach((doc) => {
          if (doc.file && doc.file instanceof File) {
            newDocuments.push(doc);
            // Ajouter le fichier au FormData
            formData.append("files", doc.file);
          } else {
            existingDocuments.push(doc);
          }
        });

        // Ajouter les métadonnées
        formData.append(
          "newDocuments",
          JSON.stringify(
            newDocuments.map((d) => ({
              id: d.id,
              name: d.name,
              size: d.size,
              type: d.type,
            }))
          )
        );

        formData.append("existingDocuments", JSON.stringify(existingDocuments));
        formData.append("documentsToDelete", JSON.stringify(documentsToDelete));

        // Ajouter seulement les données minimales de la période
        // Ne pas inclure les dates pour éviter la validation de chevauchement
        const periodDataForUpdate = {
          id: period.id,
          name: period.name,
          hostingId: period.hostingId,
          currency: period.currency || "EUR",
          minStay: period.minStay || 1,
          maxStay: period.maxStay || 30,
          startDate: period.startDate,
          endDate: period.endDate,
        };
        formData.append("periodData", JSON.stringify(periodDataForUpdate));

        const response = await fetch(`/api/pricing/periods/${periodId}`, {
          method: "PUT",
          body: formData, // Pas de Content-Type, le navigateur le définit automatiquement
        });

        if (!response.ok) {
          throw new Error(`Erreur: ${response.status}`);
        }
      } else {
        // Pas de nouveaux fichiers, utiliser JSON normal
        const dataForUpdate = {
          ...period,
          documents,
          documentsToDelete,
        };
        const response = await fetch(
          `/api/pricing/periods/${periodId}?forceOverlap=true`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dataForUpdate),
          }
        );

        if (!response.ok) {
          throw new Error(`Erreur: ${response.status}`);
        }
      }

      toast({
        title: "Documents enregistrés",
        description: "Les documents ont été mis à jour avec succès",
        status: "success",
      });

      // Recharger les données
      await mutatePeriodsData();
      setDocumentsModalPeriodId(null);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder les documents",
        status: "error",
      });
      console.error(error);
    } finally {
      setIsSubmittingDocuments(false);
    }
  };

  // Ref pour la modal de pricing
  const roomPricingModalRef = useRef<HTMLDivElement>(null);

  // Calcul du nombre de nuits
  const startDate = watch("startDate");
  const endDate = watch("endDate");

  const numberOfNights = useMemo(() => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = end.getTime() - start.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 0;
    }
    return 0;
  }, [startDate, endDate]);

  // URL params management
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get modal state from URL
  const roomPricingModalPeriodIdFromUrl = searchParams.get("pricingModal");

  // Update roomPricingModalPeriodId when URL changes
  useEffect(() => {
    setRoomPricingModalPeriodId(roomPricingModalPeriodIdFromUrl);
  }, [roomPricingModalPeriodIdFromUrl]);

  // Function to update URL when opening/closing modal
  const handleRoomPricingModalToggle = (periodId: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (periodId) {
      params.set("pricingModal", periodId);
    } else {
      params.delete("pricingModal");
    }
    router.push(`?${params.toString()}`);
  };

  // Function to scroll to top in the room pricing modal
  const handleScrollToTop = () => {
    const container = roomPricingModalRef.current;
    if (!container) {
      console.error("⚠️ Pas de ref sur #modalTop !");
      return;
    }

    requestAnimationFrame(() => {
      container.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  const handleShowSubPeriodsClick = (period: PricingPeriodFormData) => {
    if (selectedPeriodForSubPeriods?.id !== period.id) {
      setEditingMultiRoomPricingForPeriodId(null);
      setShowingPriceDetailsForPeriodId(null);
    }
    handleShowSubPeriods(period);
  };

  return (
    <div className="flex flex-col gap-6">
      <BlockTitle
        title="Périodes tarifaires"
        icon={<Calendar className="w-5 h-5 text-white" />}
        color="#C7B198"
        defaultFolded={false}
        rightElementOutside={
          <Button
            type="button"
            className="ml-4"
            onClick={handleAddNewPeriod}
            variant="primary"
          >
            <Plus className="w-4 h-4" /> Nouvelle période
          </Button>
        }
      >
        {isLoading && <div className="py-8 text-center">Chargement...</div>}

        {!isLoading && pricingPeriods.length === 0 && !showForm && (
          <div className="py-6 text-center bg-gray-50 rounded-md">
            <p className="text-gray-500">Aucune période tarifaire définie</p>
            <Button
              variant="secondary"
              type="button"
              onClick={handleAddNewPeriod}
            >
              <Plus className="w-4 h-4" /> Ajouter une période
            </Button>
          </div>
        )}

        {!isLoading && (
          <div className="grid gap-6">
            {showForm && (
              <BlockTitle
                title={
                  selectedPeriodId ? "Modifier la période" : "Nouvelle période"
                }
                icon={<Calendar className="w-5 h-5 text-white" />}
                color="#B8A082"
                defaultFolded={false}
                classNames={{
                  content:
                    "bg-white p-6 rounded-lg border border-gray-200 shadow-sm",
                }}
              >
                <div className="space-y-6">
                  {/* Première ligne : Nom, Date de début, Date de fin, Nombre de nuits */}
                  <div className="grid grid-cols-4 gap-4">
                    <LabelBlock
                      label="Nom de la période"
                      error={errors.name?.message}
                    >
                      <Input
                        type="text"
                        {...register("name")}
                        placeholder="Ex: Haute Saison Été 2025"
                      />
                    </LabelBlock>
                    <LabelBlock
                      label="Date de début"
                      error={errors.startDate?.message}
                      icon={Calendar}
                    >
                      <Input {...register("startDate")} type="date" />
                    </LabelBlock>
                    <LabelBlock
                      label="Date de fin"
                      error={errors.endDate?.message}
                      icon={Calendar}
                    >
                      <Input {...register("endDate")} type="date" />
                    </LabelBlock>
                    <LabelBlock label="Nombre de nuits" icon={Clock}>
                      <div className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-md text-sm font-medium text-gray-700">
                        {numberOfNights > 0
                          ? `${numberOfNights} nuit${
                              numberOfNights > 1 ? "s" : ""
                            }`
                          : "-"}
                      </div>
                    </LabelBlock>
                  </div>

                  {/* Deuxième ligne : Durées et Devise */}
                  <div className="grid grid-cols-3 gap-4">
                    <LabelBlock
                      label="Min. (nuits)"
                      error={errors.minStay?.message}
                      icon={Clock}
                    >
                      <Input
                        {...register("minStay", { valueAsNumber: true })}
                        type="number"
                        min="1"
                      />
                    </LabelBlock>
                    <LabelBlock
                      label="Max. (nuits)"
                      error={errors.maxStay?.message}
                      icon={Clock}
                    >
                      <Input
                        {...register("maxStay", { valueAsNumber: true })}
                        type="number"
                        min="1"
                      />
                    </LabelBlock>
                    <LabelBlock
                      label="Devise"
                      error={errors.currency?.message}
                      icon={
                        <Image
                          src="/images/icones/money.png"
                          alt="Devise"
                          width={16}
                          height={16}
                          className="w-4 h-4"
                        />
                      }
                    >
                      <Controller
                        name="currency"
                        control={control}
                        render={({ field }) => (
                          <Select {...field} options={currencyOptions} />
                        )}
                      />
                    </LabelBlock>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        reset();
                      }}
                    >
                      Annuler
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSubmit((data) => onSubmit(data))}
                      variant="primary"
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? "Enregistrement..."
                        : selectedPeriodId
                        ? "Mettre à jour"
                        : "Enregistrer"}
                    </Button>
                  </div>
                </div>
              </BlockTitle>
            )}
            {pricingPeriods.map((period) => {
              return (
                <div
                  key={period.id}
                  className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden hover:shadow-2xl transition-shadow duration-300"
                >
                  <div className="flex items-stretch">
                    {/* Section gauche avec nom de la période */}
                    <div className="flex-shrink-0 w-64 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 flex flex-col items-center justify-center relative overflow-hidden p-4">
                      <div className="absolute inset-0 bg-black/10"></div>
                      <div className="relative z-10 text-center">
                        <Calendar className="w-6 h-6 text-white mx-auto mb-3" />
                        <h3 className="text-lg font-bold text-white leading-tight">
                          {period.name}
                        </h3>
                      </div>
                      {/* Effet de design */}
                      <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-white/10 rounded-full"></div>
                      <div className="absolute -top-2 -left-2 w-16 h-16 bg-white/5 rounded-full"></div>
                    </div>

                    {/* Contenu principal */}
                    <div className="flex-1 p-4 flex flex-col justify-center">
                      <div>
                        {/* Informations en grille */}
                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <Calendar className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-500">
                                Période
                              </div>
                              <div className="text-base font-semibold text-gray-900">
                                {formatDateRange(
                                  period.startDate,
                                  period.endDate
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                              <Clock className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-500">
                                Nombre de nuitées
                              </div>
                              <div className="text-base font-semibold text-gray-900">
                                {Math.ceil(
                                  (new Date(period.endDate).getTime() -
                                    new Date(period.startDate).getTime()) /
                                    (1000 * 60 * 60 * 24)
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                              <DollarSign className="w-5 h-5 text-yellow-600" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-500">
                                Devise
                              </div>
                              <div className="text-base font-semibold text-gray-900">
                                {period.currency}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                              <Clock className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-500">
                                Séjour minimal
                              </div>
                              <div className="text-base font-semibold text-gray-900">
                                {period.minStay || 1} nuit
                                {(period.minStay || 1) > 1 ? "s" : ""}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                              <Clock className="w-5 h-5 text-teal-600" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-500">
                                Séjour maximal
                              </div>
                              <div className="text-base font-semibold text-gray-900">
                                {period.maxStay
                                  ? `${period.maxStay} nuit${
                                      period.maxStay > 1 ? "s" : ""
                                    }`
                                  : "Illimité"}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Informations de restauration */}
                        <div className="mb-4">
                          <RestaurantSummary
                            period={`Période : ${period.name} du ${new Date(
                              period.startDate
                            ).toLocaleDateString("fr-FR")} au ${new Date(
                              period.endDate
                            ).toLocaleDateString("fr-FR")}`}
                            periodId={period.id}
                            entityId={hostingId}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Boutons d'action - style maquette droite */}
                    <div className="flex flex-col justify-center p-4 bg-gray-50 border-l border-gray-200">
                      <div className="space-y-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditPeriod(period)}
                          title="Modifier la période"
                          className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 p-2"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setRestorationModalPeriodId(period.id)}
                          title="Gérer la restauration"
                          className="bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100 p-2"
                        >
                          <UtensilsCrossed className="w-4 h-4" />
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDocumentsModalPeriodId(period.id)}
                          title="Gérer les documents"
                          className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 p-2 relative"
                        >
                          <FileText className="w-4 h-4" />
                          {period.documents && period.documents.length > 0 && (
                            <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                              {period.documents.length}
                            </span>
                          )}
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleRoomPricingModalToggle(period.id)
                          }
                          title="Configurer les tarifs des chambres"
                          className="bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 p-2"
                        >
                          <Image
                            src="/images/icones/money.png"
                            alt="Configurer les tarifs des chambres"
                            width={16}
                            height={16}
                            className="w-4 h-4"
                          />
                        </Button>
                      </div>

                      <div className="mt-4">
                        <Button
                          variant="transparent"
                          size="sm"
                          onClick={() => handleShowSubPeriodsClick(period)}
                          title="Créer sous période"
                        >
                          Créer sous période
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Modals */}
                  <Modal
                    ref={roomPricingModalRef}
                    isOpen={roomPricingModalPeriodId === period.id}
                    onClose={() => handleRoomPricingModalToggle(null)}
                    title="Configuration des tarifs des chambres"
                    classNames={{
                      content: "max-w-7xl",
                    }}
                  >
                    <RoomPricingWithTabs
                      periodName={period.name}
                      periodId={period.id}
                      hostingId={hostingId}
                      onScrollToTop={handleScrollToTop}
                    />
                  </Modal>

                  {editingMultiRoomPricingForPeriodId === period.id &&
                    hostingId && (
                      <div className="border-t p-0">
                        {" "}
                        <PeriodMultiRoomPricing
                          hostingId={hostingId}
                          periodId={period.id as string}
                          periodName={period.name}
                          onClose={() =>
                            setEditingMultiRoomPricingForPeriodId(null)
                          }
                        />
                      </div>
                    )}

                  {showingPriceDetailsForPeriodId === period.id &&
                    hostingId && (
                      <div className="border-t p-4 bg-gray-50">
                        <PeriodRoomPricingDetails
                          hostingId={hostingId}
                          periodId={period.id as string}
                          periodName={period.name}
                        />
                      </div>
                    )}

                  <Modal
                    isOpen={restaurationModalPeriodId === period.id}
                    onClose={() => setRestorationModalPeriodId(null)}
                    title={`Configuration de la restauration - ${period.name}`}
                    classNames={{
                      content: "max-w-7xl",
                    }}
                  >
                    <RestorationForm ageTypes={ageTypes} periodId={period.id} />
                  </Modal>

                  <PeriodDocumentsModal
                    period={period}
                    isOpen={documentsModalPeriodId === period.id}
                    onClose={() => setDocumentsModalPeriodId(null)}
                    onSubmit={async (documents, documentsToDelete) => {
                      await handleDocumentsSubmit(
                        period.id as string,
                        documents,
                        documentsToDelete
                      );
                    }}
                    isSubmitting={isSubmittingDocuments}
                  />

                  {selectedPeriodForSubPeriods?.id === period.id &&
                    editingMultiRoomPricingForPeriodId !== period.id &&
                    showingPriceDetailsForPeriodId !== period.id && (
                      <div className="border-t p-4 bg-gray-50">
                        <SubPricingPeriodForm
                          pricingPeriodId={period.id as string}
                          parentStartDate={period.startDate}
                          parentEndDate={period.endDate}
                          parentName={period.name}
                          cachedSubPeriods={
                            cachedSubPeriods[period.id as string]
                          }
                          onUpdateCache={(subPeriods) =>
                            updateSubPeriodsCache(
                              period.id as string,
                              subPeriods
                            )
                          }
                          hostingId={hostingId}
                        />
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        )}
      </BlockTitle>

      {/* Modal de confirmation des chevauchements */}
      <OverlapConfirmationModal
        isOpen={overlapModal.isOpen}
        onClose={closeOverlapModal}
        onConfirm={confirmOverlap}
        overlappingPeriods={overlapModal.overlappingPeriods}
        newPeriodDates={{
          startDate: watch("startDate"),
          endDate: watch("endDate"),
          name: watch("name"),
        }}
      />
    </div>
  );
}
