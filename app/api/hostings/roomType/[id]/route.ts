import { NextRequest } from "next/server";

const roomTypeRoute = async (req: NextRequest) => {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
};

export const POST = roomTypeRoute;
