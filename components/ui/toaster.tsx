"use client";

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";

export function Toaster() {
  const { toasts, dismiss } = useToast();

  return (
    <ToastProvider>
      {toasts.map(function ({
        id,
        title,
        description,
        action,
        status = "info",
        ...props
      }) {
        return (
          <Toast key={id} {...props}>
            <div
              className={`fixed bg-white shadow-lg rounded-lg p-6 border border-gray-200 top-8 left-1/2 -translate-x-1/2 z-[999] flex flex-col gap-4 ${
                status === "success"
                  ? "bg-green-500"
                  : status === "error"
                  ? "bg-red-500"
                  : status === "warning"
                  ? "bg-yellow-500"
                  : status === "info"
                  ? "bg-blue-500"
                  : "bg-gray-200"
              }`}
            >
              <div className="relative">
                <button
                  onClick={() => dismiss(id)}
                  className="absolute -right-2 -top-2 text-red-400 hover:text-gray-600"
                >
                  ✕
                </button>
                {title && (
                  <ToastTitle className="text-xl font-semibold mb-2">
                    {title}
                  </ToastTitle>
                )}
                {description && (
                  <ToastDescription className="text-gray-600 text-xl">
                    {description}
                  </ToastDescription>
                )}
              </div>
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
