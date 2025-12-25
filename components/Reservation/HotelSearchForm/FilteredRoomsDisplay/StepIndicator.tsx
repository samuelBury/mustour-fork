interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  isRecap: boolean;
}

/**
 * Indicateur d'etapes du wizard.
 */
export const StepIndicator = ({
  currentStep,
  totalSteps,
  isRecap,
}: StepIndicatorProps) => {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-3">
        <span className="text-lg font-semibold text-gray-800">
          {isRecap
            ? "Recapitulatif"
            : `Chambre ${currentStep + 1} / ${totalSteps}`}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {Array.from({ length: totalSteps }).map((_, idx) => (
          <div
            key={idx}
            className={`w-3 h-3 rounded-full transition-colors ${
              idx < currentStep
                ? "bg-emerald-500"
                : idx === currentStep && !isRecap
                ? "bg-emerald-400 ring-2 ring-emerald-200"
                : "bg-gray-300"
            }`}
          />
        ))}
        <div
          className={`w-3 h-3 rounded-full transition-colors ${
            isRecap ? "bg-emerald-500 ring-2 ring-emerald-200" : "bg-gray-300"
          }`}
        />
      </div>
    </div>
  );
};
