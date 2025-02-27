// /lib/db/repositories/index.ts
import { PrismaHostingRepository } from "./implementations/prismaHostingRepository";
import { db } from "@/lib/database/db";
import { PrismaGeneralInfoRepository } from "./implementations/prismaGeneralInfoRepository";

export const hostingRepository = new PrismaHostingRepository(db);
export const generalInfosRepository = new PrismaGeneralInfoRepository(db);
