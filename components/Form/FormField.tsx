"use client";

interface FormFieldProps {
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({ error, children, className = "" }: FormFieldProps) {
  return (
    <div className={`min-h-[10px] space-y-0.5 ${className}`}>
      {error && (
        <span className="text-xs font-medium text-red-200 ml-2">{error}</span>
      )}
      {children}
    </div>
  );
}
