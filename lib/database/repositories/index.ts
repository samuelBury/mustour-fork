// /lib/db/repositories/index.ts
import { PrismaHostingRepository } from "./implementations/prismaHostingRepository";
import { db } from "@/lib/database/db";
import { PrismaGeneralInfoRepository } from "./implementations/prismaGeneralInfoRepository";
import { PrismaVariousInfosRepository } from "./implementations/prismaVariousInfosRepository";
import { PrismaDistanceRepository } from "./implementations/prismaDistanceRepository";

export const hostingRepository = new PrismaHostingRepository(db);
export const generalInfosRepository = new PrismaGeneralInfoRepository(db);
export const variousInfosRepository = new PrismaVariousInfosRepository(db);
export const distanceRepository = new PrismaDistanceRepository(db);
