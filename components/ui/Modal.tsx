"use client";
import { createPortal } from "react-dom";
import { twMerge } from "tailwind-merge";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  classNames?: {
    modal?: string;
    title?: string;
    closeButton?: string;
    content?: string;
    input?: string;
    select?: string;
    textarea?: string;
    overlay?: string;
  };
}

export function Modal({
  isOpen,
  onClose,
  classNames,
  title,
  children,
}: ModalProps) {
  if (!isOpen) return null;

  return createPortal(
    <div
      className={twMerge(
        "fixed inset-0 z-50 overflow-y-auto",
        classNames?.modal
      )}
    >
      <div
        className={twMerge(
          "fixed inset-0 bg-black/60 backdrop-blur-sm",
          classNames?.overlay
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative min-h-screen flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className={twMerge(
            "relative bg-white rounded-lg shadow-xl w-full",
            classNames?.content
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-4 border-b">
            <h3
              className={twMerge(
                "text-xl font-semibold text-[rgb(22,102,120)]",
                classNames?.title
              )}
            >
              {title}
            </h3>
            <button
              onClick={onClose}
              className={twMerge(
                "text-gray-400 hover:text-gray-500 transition-colors",
                classNames?.closeButton
              )}
            >
              ✕
            </button>
          </div>

          <div className="p-6 [&_input]:text-black [&_input]:caret-black [&_select]:text-black [&_textarea]:text-black [&_option]:text-black">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

<style jsx global>{`
  @keyframes fadeOut {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }

  .animate-fade-out {
    animation: fadeOut 2s ease-out forwards;
  }
`}</style>;
