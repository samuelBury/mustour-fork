import { Modal } from "@/components/ui/Modal";
import { useDropzone } from "react-dropzone";
import {
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
import { ClientFormData } from "@/types/client";
import { Eye, File, Trash2, Upload } from "lucide-react";
import { useState } from "react";

interface DocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  register: UseFormRegister<ClientFormData>;
  setValue: UseFormSetValue<ClientFormData>;
  watch: UseFormWatch<ClientFormData>;
  onDeleteDocument: (id: string) => void;
}

export const DocumentsModal = ({
  isOpen,
  onClose,
  register,
  setValue,
  watch,
  onDeleteDocument,
}: DocumentsModalProps) => {
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const documents = watch("documents") || [];

  const onDrop = async (acceptedFiles: File[]) => {
    setUploading(true);
    try {
      const currentDocs = documents;
      const newDocs = acceptedFiles.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        type: file.type,
        file: file,
        url: URL.createObjectURL(file),
      }));

      setValue("documents", [...currentDocs, ...newDocs], {
        shouldValidate: true,
      });
    } catch (error) {
      console.error("Error uploading files:", error);
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
  });

  const removeDocument = (index: number, id?: string) => {
    if (id && !id.startsWith("local-")) {
      onDeleteDocument(id);
    }
    const newDocs = [...documents];
    newDocs.splice(index, 1);
    setValue("documents", newDocs, { shouldValidate: true });
  };

  const handleDownload = async (url: string, name: string) => {
    try {
      setDownloading(name);
      // Si c'est une URL blob (nouveau fichier), on télécharge directement
      if (url.startsWith("blob:")) {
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

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Documents">
      <div className="space-y-4">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-2">
            {isDragActive
              ? "Déposez les fichiers ici"
              : "Glissez et déposez des fichiers ici, ou cliquez pour sélectionner"}
          </p>
        </div>

        {uploading && <p className="text-center">Chargement en cours...</p>}

        <div className="space-y-2">
          {documents.map((doc, index) => (
            <div
              key={doc.id || index}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <a
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-700 cursor-pointer"
                onClick={(e) => {
                  e.preventDefault();
                  handleDownload(doc.url, doc.name);
                }}
              >
                <div className="flex items-center space-x-3">
                  <File className="h-5 w-5 text-gray-400" />
                  <span className="text-sm">
                    {doc.name}
                    {downloading === doc.name &&
                      " (Téléchargement en cours...)"}
                  </span>
                </div>{" "}
              </a>
              <button
                type="button"
                onClick={() => removeDocument(index, doc.id)}
                className="text-red-500 hover:text-red-700"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
