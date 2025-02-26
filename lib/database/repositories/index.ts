// /lib/db/repositories/index.ts
import { PrismaHostingRepository } from "./implementations/prismaHostingRepository";
import { db } from "@/lib/database/db";

export const hostingRepository = new PrismaHostingRepository(db);
