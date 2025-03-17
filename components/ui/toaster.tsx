"use client";

import { useToast } from "@/components/ui/use-toast";
import { ToastProvider } from "@/components/ui/toast";
import { X } from "lucide-react";

export function Toaster() {
  const { toasts, dismiss } = useToast();

  return (
    <ToastProvider>
      {toasts.map(
        ({ id, title, description, action, status = "info", ...props }) => (
          <div
            key={id}
            className={`fixed top-8 left-1/2 -translate-x-1/2 z-[999] w-auto max-w-md bg-white shadow-lg rounded-lg p-4 border border-gray-200 ${
              status === "success"
                ? "border-l-4 border-l-green-500"
                : status === "error"
                ? "border-l-4 border-l-red-500"
                : status === "warning"
                ? "border-l-4 border-l-yellow-500"
                : "border-l-4 border-l-blue-500"
            }`}
            role="alert"
          >
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  dismiss(id);
                }}
                className="absolute -top-1 -right-1 p-1 rounded-full bg-gray-100 hover:bg-gray-200"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>

              {title && (
                <div className="text-lg font-semibold mb-1">{title}</div>
              )}
              {description && (
                <div className="text-gray-600">{description}</div>
              )}
              {action && <div className="mt-2">{action}</div>}
            </div>
          </div>
        )
      )}
    </ToastProvider>
  );
}
