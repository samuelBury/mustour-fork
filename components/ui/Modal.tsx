"use client";
import { createPortal } from "react-dom";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="fixed inset-0 bg-black bg-opacity-25"
          onClick={onClose}
        />

        <div className="relative bg-white rounded-lg shadow-xl w-full mx-4">
          <div className="flex items-center justify-between p-4 border-b">
            <h3 className="text-xl font-semibold text-[rgb(22,102,120)]">
              {title}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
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
