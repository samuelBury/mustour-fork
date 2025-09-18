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
  entityType?: "flight" | "autocar";
  entityId?: string;
  initialDocuments?: DocumentData[];
  onSaveDocuments?: (documents: DocumentData[]) => Promise<void>;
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
}: DocumentsModalProps<T>) {
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const documents =
    (watch("documents" as Path<T>) as DocumentData[] | undefined) ||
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
        "documents" as Path<T>,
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
    setValue("documents" as Path<T>, newDocs as PathValue<T, Path<T>>, {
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
      <div className="flex flex gap-6 w-full">
        {/* Liste des documents */}
        {documents.length > 0 && (
          <div className="space-y-3 w-full">
            <h3 className="font-medium text-gray-700">
              Documents ({documents.length})
            </h3>
            <div className="max-h-80 overflow-y-auto pr-2">
              {documents.map((doc: DocumentData, index: number) => (
                <div
                  key={doc.id || index}
                  className="flex items-center p-4 bg-white border border-gray-200 rounded-lg mb-2 shadow-sm hover:shadow transition-all group"
                >
                  <div className="flex-none mr-3">
                    <FileIcon className="h-5 w-5 text-blue-500" />{" "}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="truncate font-medium text-gray-800">
                      {doc.name}
                    </div>
                    {doc.size && (
                      <div className="text-xs text-gray-500">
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
                      className="p-2 text-gray-500 hover:text-blue-600 rounded-full hover:bg-blue-50 transition-colors"
                      title="Télécharger"
                      disabled={downloading === doc.name}
                    >
                      {downloading === doc.name ? (
                        <div className="h-5 w-5 border-2 border-t-blue-500 border-blue-200 rounded-full animate-spin"></div>
                      ) : (
                        <Download className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDocument(index, doc.id)}
                      className="p-2 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Zone de drop */}
        <div
          {...getRootProps()}
          className={`border-2 w-full border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
            isDragActive
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="mx-auto h-14 w-14 text-blue-400 mb-3" />
          <p className="text-lg font-medium text-gray-700">
            {isDragActive
              ? "Déposez les fichiers ici"
              : "Ajouter des documents"}
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Glissez et déposez vos fichiers ou cliquez pour parcourir
            <br />
            <span className="text-xs text-gray-500">
              (Formats acceptés : PDF, JPG, JPEG, PNG, DOCX)
              <br />
              (Max 10 fichiers) (Taille maximale : 10MB)
              <br />
              (Max 5MB par fichier)
            </span>
            <br />
            {fileRejections.length > 0 && (
              <span className="text-red-500">
                Certains fichiers sont trop volumineux.
              </span>
            )}
          </p>
          {uploading && (
            <div className="mt-3">
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div className="bg-blue-500 h-2.5 rounded-full w-[70%] animate-pulse"></div>
              </div>
              <p className="text-sm text-blue-500 mt-1">
                Chargement en cours...
              </p>
            </div>
          )}
        </div>

        {/* Bouton de submit optionnel */}
        {(onSubmit || onSaveDocuments) && (
          <div className="mt-6 flex justify-end">
            <Button
              onClick={async () => {
                if (onSaveDocuments && entityType && entityId) {
                  await onSaveDocuments(documents);
                } else if (onSubmit) {
                  onSubmit();
                }
              }}
              disabled={isSubmitting || uploading}
              className={`px-6 py-2.5 rounded-lg font-medium text-white transition-all duration-200 ${
                isSubmitting || uploading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 active:bg-blue-800"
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
        )}
      </div>
    </Modal>
  );
}
