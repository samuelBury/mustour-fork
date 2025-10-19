import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { entityService } from "@/services/entity/entity.service";
import { parseEntityFormData } from "@/lib/entity/utils/formDataParser";
import { TRPCError } from "@trpc/server";
import { EntityType } from "@/types/entity";

// Schema pour les paramètres de requête
const entityTypeSchema = z.enum(["client", "company"]);

const searchParamsSchema = z.object({
  query: z.string().optional(),
  limit: z.number().optional(),
  offset: z.number().optional(),
  orderBy: z.string().optional(),
  orderDirection: z.enum(["asc", "desc"]).optional(),
});

// Router pour les opérations d'entité génériques
export const entityRouter = router({
  // ===============================================
  // QUERIES
  // ===============================================

  getById: protectedProcedure
    .input(z.object({
      entityType: entityTypeSchema,
      id: z.string()
    }))
    .query(async ({ ctx, input }) => {
      const result = await entityService.findById(
        input.entityType as EntityType,
        input.id,
        true // includeRelations
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return result.data;
    }),

  search: protectedProcedure
    .input(z.object({
      entityType: entityTypeSchema,
      params: searchParamsSchema
    }))
    .query(async ({ ctx, input }) => {
      const result = await entityService.search(
        input.entityType as EntityType,
        {
          ...input.params,
          organizationId: ctx.organizationId
        }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return result.data;
    }),

  // ===============================================
  // MUTATIONS
  // ===============================================

  create: protectedProcedure
    .input(z.object({
      entityType: entityTypeSchema,
      data: z.any() // Les données seront validées par le entityService avec les schémas appropriés
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.create(
        input.entityType as EntityType,
        input.data,
        ctx.organizationId,
        ctx.user.id
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_ALREADY_EXISTS" ? "CONFLICT" : "BAD_REQUEST",
          message: result.error
        });
      }

      return result.data;
    }),

  update: protectedProcedure
    .input(z.object({
      entityType: entityTypeSchema,
      entityId: z.string(),
      data: z.any() // Les données seront validées par le entityService avec les schémas appropriés
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.update(
        input.entityType as EntityType,
        input.entityId,
        input.data,
        ctx.user.id
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "BAD_REQUEST",
          message: result.error
        });
      }

      return result.data;
    }),

  delete: protectedProcedure
    .input(z.object({
      entityType: entityTypeSchema,
      id: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.delete(
        input.entityType as EntityType,
        input.id,
        ctx.user.id
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return { success: true };
    }),
});

// Routes spécifiques pour Company (utilisant le système entity)
export const companyRouter = router({
  // Récupérer toutes les sociétés
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const result = await entityService.search("company", {
      organizationId: ctx.organizationId
    });

    if (!result.success) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: result.error
      });
    }

    return result.data;
  }),

  // Récupérer une société par ID
  getById: protectedProcedure
    .input(z.string())
    .query(async ({ ctx, input }) => {
      const result = await entityService.findById("company", input, true);

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return result.data;
    }),

  // Créer une nouvelle société
  create: protectedProcedure
    .input(z.any()) // Le schéma sera validé par entityService
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.create(
        "company",
        input,
        ctx.organizationId,
        ctx.user.id
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_ALREADY_EXISTS" ? "CONFLICT" : "BAD_REQUEST",
          message: result.error
        });
      }

      return result.data;
    }),

  // Mettre à jour une société
  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      data: z.any()
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.update(
        "company",
        input.id,
        input.data,
        ctx.user.id
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "BAD_REQUEST",
          message: result.error
        });
      }

      return result.data;
    }),

  // Supprimer une société
  delete: protectedProcedure
    .input(z.string())
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.delete("company", input, ctx.user.id);

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return { success: true };
    }),

  // Rechercher des sociétés
  search: protectedProcedure
    .input(searchParamsSchema)
    .query(async ({ ctx, input }) => {
      const result = await entityService.search("company", {
        ...input,
        organizationId: ctx.organizationId
      });

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return result.data;
    }),
});

// Routes spécifiques pour Client (utilisant le système entity)
export const clientRouter = router({
  // Récupérer tous les clients
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const result = await entityService.search("client", {
      organizationId: ctx.organizationId
    });

    if (!result.success) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: result.error
      });
    }

    return result.data;
  }),

  // Récupérer un client par ID
  getById: protectedProcedure
    .input(z.string())
    .query(async ({ ctx, input }) => {
      const result = await entityService.findById("client", input, true);

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return result.data;
    }),

  // Créer un nouveau client
  create: protectedProcedure
    .input(z.any()) // Le schéma sera validé par entityService
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.create(
        "client",
        input,
        ctx.organizationId,
        ctx.user.id
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_ALREADY_EXISTS" ? "CONFLICT" : "BAD_REQUEST",
          message: result.error
        });
      }

      return result.data;
    }),

  // Mettre à jour un client
  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      data: z.any()
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.update(
        "client",
        input.id,
        input.data,
        ctx.user.id
      );

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "BAD_REQUEST",
          message: result.error
        });
      }

      return result.data;
    }),

  // Supprimer un client
  delete: protectedProcedure
    .input(z.string())
    .mutation(async ({ ctx, input }) => {
      const result = await entityService.delete("client", input, ctx.user.id);

      if (!result.success) {
        throw new TRPCError({
          code: result.code === "ENTITY_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return { success: true };
    }),

  // Rechercher des clients
  search: protectedProcedure
    .input(searchParamsSchema)
    .query(async ({ ctx, input }) => {
      const result = await entityService.search("client", {
        ...input,
        organizationId: ctx.organizationId
      });

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error
        });
      }

      return result.data;
    }),
});