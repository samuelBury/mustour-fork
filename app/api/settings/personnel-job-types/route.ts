import { NextResponse } from "next/server";
import { getPersonnelJobTypes } from "@/actions/personnelJobTypes";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";

export const GET = withErrorHandling(async () => {
  const jobTypes = await getPersonnelJobTypes();
  return NextResponse.json({ jobTypes });
});
