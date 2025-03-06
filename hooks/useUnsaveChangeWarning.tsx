import { useEffect } from "react";

interface UseUnsavedChangesWarningProps {
  isDirty: boolean;
}

const useUnsavedChangesWarning = ({
  isDirty,
}: UseUnsavedChangesWarningProps) => {
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isDirty) {
        event.preventDefault();
      }
    };

    if (isDirty) {
      window.addEventListener("beforeunload", handleBeforeUnload);
    }

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);
};

export default useUnsavedChangesWarning;
