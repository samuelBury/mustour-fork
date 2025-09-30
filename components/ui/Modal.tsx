"use client";
import React, { forwardRef } from "react";
import { createPortal } from "react-dom";
import { twMerge } from "tailwind-merge";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string | React.ReactNode;
  children: React.ReactNode;
  classNames?: {
    modal?: string;
    title?: string;
    closeButton?: string;
    content?: string;
    overlay?: string;
  };
}

export const Modal = forwardRef<HTMLDivElement, ModalProps>(function Modal(
  { isOpen, onClose, classNames, title, children },
  ref
) {
  if (!isOpen) return null;

  return createPortal(
    <div className={twMerge("fixed inset-0 z-50", classNames?.modal)}>
      {/* Overlay */}
      <div
        className={twMerge("fixed inset-0 bg-black/60 backdrop-blur-sm", classNames?.overlay)}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-hidden="true"
      />

      {/* Wrapper flex+paddings + scroll si contenu trop grand */}
      <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
        <div
          ref={ref}
          id="modalTop"
          className={twMerge(
            "relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto pointer-events-auto",
            classNames?.content
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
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

          {/* Contenu */}
          <div className="p-6 [&_input]:text-black [&_input]:caret-black [&_select]:text-black [&_textarea]:text-black [&_option]:text-black">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
});
