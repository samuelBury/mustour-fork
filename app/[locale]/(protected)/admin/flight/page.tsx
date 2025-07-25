import { getSettingsWithReservationClasses } from "@/actions/settings";
import { SettingValue_reservationClass } from "@prisma/client";
import ReservationClassForm from "./components/reservationClassForm";

const FlightPage = async () => {
  const settings = await getSettingsWithReservationClasses();

  return (
    <div>
      <ReservationClassForm
        initialData={
          settings?.reservationClasses?.map(
            (item: SettingValue_reservationClass) => item.code
          ) || []
        }
      />
    </div>
  );
};

export default FlightPage;
