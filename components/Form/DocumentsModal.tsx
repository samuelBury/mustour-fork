import { Modal } from "@/components/ui/Modal";
import { useDropzone } from "react-dropzone";
import {
  UseFormSetValue,
  UseFormWatch,
  FieldValues,
  Path,
  PathValue,
} from "react-hook-form";
import { Download, FileIcon, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { DocumentData } from "@/types";
import Button from "@/components/Button";

interface DocumentsModalProps<T extends FieldValues = FieldValues> {
  isOpen: boolean;
  onClose: () => void;
  setValue: UseFormSetValue<T>;
  watch: UseFormWatch<T>;
  onDeleteDocument: (id: string) => void;
  onSubmit?: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
  entityType?: "flight" | "autocar" | "pricingPeriod";
  entityId?: string;
  initialDocuments?: DocumentData[];
  onSaveDocuments?: (documents: DocumentData[]) => Promise<void>;
  fieldName?: Path<T>;
}

export function DocumentsModal<T extends FieldValues = FieldValues>({
  isOpen,
  onClose,
  setValue,
  watch,
  onDeleteDocument,
  onSubmit,
  submitLabel = "Enregistrer",
  isSubmitting = false,
  entityType,
  entityId,
  initialDocuments,
  onSaveDocuments,
  fieldName,
}: DocumentsModalProps<T>) {
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const documentsFieldName = fieldName || ("documents" as Path<T>);
  const documents =
    (watch(documentsFieldName) as DocumentData[] | undefined) ||
    initialDocuments ||
    [];

  const onDrop = async (acceptedFiles: File[]) => {
    setUploading(true);
    try {
      const currentDocs = documents;
      const newDocs = acceptedFiles.map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type,
        file: file,
        url: URL.createObjectURL(file),
      }));

      setValue(
        documentsFieldName,
        [...currentDocs, ...newDocs] as PathValue<T, Path<T>>,
        {
          shouldValidate: true,
        }
      );
    } catch (error) {
      console.error("Error uploading files:", error);
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      onDrop,
      multiple: true,
      maxSize: 5 * 1024 * 1024, // 5MB
      maxFiles: 10,

      accept: {
        "application/pdf": [".pdf"],
        "image/*": [".jpg", ".jpeg", ".png"],
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
          [".docx"],
      },
    });

  const removeDocument = (index: number, id?: string) => {
    if (id && !id.startsWith("local-")) {
      onDeleteDocument(id);
    }
    const newDocs = [...documents];
    newDocs.splice(index, 1);
    setValue(documentsFieldName, newDocs as PathValue<T, Path<T>>, {
      shouldValidate: true,
    });
  };

  const handleDownload = async (url: string, name: string) => {
    try {
      setDownloading(name);
      // Si c'est une URL blob (nouveau fichier), on télécharge directement
      if (url && url.startsWith("blob:")) {
        const link = document.createElement("a");
        link.href = url;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Pour les URLs Firebase, on passe par notre API
        const response = await fetch("/api/document/download", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ url }),
        });

        if (!response.ok) {
          throw new Error("Échec du téléchargement");
        }

        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      }
    } catch (error) {
      console.error("Erreur lors du téléchargement:", error);
    } finally {
      setDownloading(null);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Documents">
      <div className="space-y-6">
        {/* Contenu principal avec disposition flexible */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Liste des documents */}
          {documents.length > 0 && (
            <div className="flex-1 space-y-3">
              <h3 className="font-semibold text-gray-800 text-base">
                Documents ({documents.length})
              </h3>
              <div className="max-h-80 overflow-y-auto pr-2 space-y-2">
                {documents.map((doc: DocumentData, index: number) => (
                  <div
                    key={doc.id || index}
                    className="flex items-center p-3 bg-gray-50 border border-gray-200 rounded-lg hover:shadow-sm hover:bg-gray-100 transition-all duration-200 group"
                  >
                    <div className="flex-none mr-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <FileIcon className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="truncate font-medium text-gray-900 text-sm">
                        {doc.name}
                      </div>
                      {doc.size && (
                        <div className="text-xs text-gray-500 mt-0.5">
                          {formatFileSize(doc.size)}
                        </div>
                      )}
                    </div>
                    <div className="flex-none flex space-x-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          handleDownload(doc.url, doc.name);
                        }}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-md hover:bg-blue-50 transition-colors duration-200"
                        title="Télécharger"
                        disabled={downloading === doc.name}
                      >
                        {downloading === doc.name ? (
                          <div className="h-4 w-4 border-2 border-t-blue-500 border-blue-200 rounded-full animate-spin"></div>
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDocument(index, doc.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors duration-200"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Zone de drop */}
          <div className="flex-1">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
                isDragActive
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
              }`}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center">
                <div className="p-3 bg-blue-100 rounded-full mb-4">
                  <Upload className="h-8 w-8 text-blue-600" />
                </div>
                <p className="text-lg font-semibold text-gray-800 mb-2">
                  {isDragActive
                    ? "Déposez les fichiers ici"
                    : "Ajouter des documents"}
                </p>
                <p className="text-sm text-gray-600 mb-3">
                  Glissez et déposez vos fichiers ou cliquez pour parcourir
                </p>
                <div className="text-xs text-gray-500 space-y-1 text-center">
                  <div>Formats acceptés : PDF, JPG, JPEG, PNG, DOCX</div>
                  <div>Maximum 10 fichiers • 5MB par fichier</div>
                </div>
                {fileRejections.length > 0 && (
                  <div className="mt-3 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-md">
                    Certains fichiers sont trop volumineux
                  </div>
                )}
                {uploading && (
                  <div className="mt-4 w-full max-w-xs">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full transition-all duration-300 animate-pulse w-3/4"></div>
                    </div>
                    <p className="text-sm text-blue-600 mt-2 font-medium">
                      Chargement en cours...
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer avec bouton de submit */}
        {(onSubmit || onSaveDocuments) && (
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                Annuler
              </button>
              <Button
                onClick={async () => {
                  if (onSaveDocuments && entityType && entityId) {
                    await onSaveDocuments(documents);
                  } else if (onSubmit) {
                    onSubmit();
                  }
                }}
                disabled={isSubmitting || uploading}
                className={`px-6 py-2 text-sm font-medium text-white rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                  isSubmitting || uploading
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-sm hover:shadow"
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center">
                    <div className="h-4 w-4 border-2 border-t-white border-white/30 rounded-full animate-spin mr-2"></div>
                    Enregistrement...
                  </span>
                ) : (
                  submitLabel
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
