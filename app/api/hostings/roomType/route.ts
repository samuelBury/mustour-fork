import { NextRequest } from "next/server";
import { withErrorHandling } from "@/lib/handlers/withErrorHandling";
import { formDataToObject } from "./util";

import { NextResponse } from "next/server";

const roomTypeRoute = async (req: NextRequest) => {
  const { searchParams } = new URL(req.url);
  const formData = await formDataToObject(req);

  console.log(formData);

  return NextResponse.json({ test: "test" });
};

export const POST = withErrorHandling(roomTypeRoute);
