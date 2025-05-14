import { useForm } from "react-hook-form";
import { TripFormData, TripFormSchema } from "@/types/trip";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/components/ui/use-toast";

export const useTrip = () => {
  const methods = useForm<TripFormData>({
    resolver: zodResolver(TripFormSchema),
    defaultValues: {
      trip: {
        currency: "EUR",
      },
      flights: [],
      transfers: [],
      accommodations: [],
    },
  });

  const onSubmit = (data: TripFormData) => {
    console.log(data);
    toast({
      title: "Données soumises",
      description: "Les données du voyage ont été soumises avec succès.",
    });
    return data;
  };

  return {
    ...methods,
    onSubmit,
  };
};

export default useTrip;
