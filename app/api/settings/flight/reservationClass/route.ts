import {
  getSettingsWithReservationClasses,
  createReservationClasses,
} from "@/actions/settings";
import { withHandlers } from "@/lib/handlers";
import { NextResponse } from "next/server";

export const GET = withHandlers(["checkAuth", "errorHandling"], async () => {
  const settings = await getSettingsWithReservationClasses();

  const reservationClasses = settings?.reservationClasses || [];

  const reservationClassesMapped = reservationClasses.map((item) => item.code);

  return NextResponse.json(
    { reservationClasses: reservationClassesMapped },
    { status: 200 }
  );
});

export const POST = withHandlers(
  ["checkAuth", "errorHandling"],
  async (req: Request) => {
    const { items } = await req.json();

    const createdItems = await createReservationClasses(items);

    return NextResponse.json({ success: true, createdItems }, { status: 201 });
  }
);
