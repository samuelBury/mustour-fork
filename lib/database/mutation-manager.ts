import { PrismaClient, Prisma } from "@prisma/client";
import prisma from "@/prisma/prismaClient";

type ModelName = Prisma.ModelName;

type CreateInput<T extends ModelName> = T extends "User"
  ? Prisma.UserCreateInput
  : T extends "Client"
  ? Prisma.ClientCreateInput
  : T extends "Flight"
  ? Prisma.FlightCreateInput
  : T extends "Product"
  ? Prisma.ProductCreateInput
  : T extends "Subscription"
  ? Prisma.SubscriptionCreateInput
  : T extends "Document"
  ? Prisma.DocumentCreateInput
  : T extends "Company"
  ? Prisma.CompanyCreateInput
  : T extends "CommercialAction"
  ? Prisma.CommercialActionCreateInput
  : T extends "Feature"
  ? Prisma.FeatureCreateInput
  : T extends "ProductUsage"
  ? Prisma.ProductUsageCreateInput
  : T extends "SecondaryAddress"
  ? Prisma.SecondaryAddressCreateInput
  : T extends "CommercialFollowUp"
  ? Prisma.CommercialFollowUpCreateInput
  : T extends "PayerLink"
  ? Prisma.PayerLinkCreateInput
  : T extends "KeyValue"
  ? Prisma.KeyValueCreateInput
  : T extends "AppFeature"
  ? Prisma.AppFeatureCreateInput
  : T extends "UserFeature"
  ? Prisma.UserFeatureCreateInput
  : T extends "Organization"
  ? Prisma.OrganizationCreateInput
  : T extends "Settings"
  ? Prisma.SettingsCreateInput
  : T extends "SettingValue_roomType"
  ? Prisma.SettingValue_roomTypeCreateInput
  : T extends "SettingValue_variousInfosHosting"
  ? Prisma.SettingValue_variousInfosHostingCreateInput
  : T extends "SettingValue_personnelJobTypes"
  ? Prisma.SettingValue_personnelJobTypesCreateInput
  : T extends "SettingValue_Reference"
  ? Prisma.SettingValue_ReferenceCreateInput
  : T extends "OauthAccount"
  ? Prisma.OauthAccountCreateInput
  : T extends "MagicLink"
  ? Prisma.MagicLinkCreateInput
  : T extends "Session"
  ? Prisma.SessionCreateInput
  : T extends "AgeType"
  ? Prisma.AgeTypeCreateInput
  : T extends "HostingAgeType"
  ? Prisma.HostingAgeTypeCreateInput
  : T extends "ClientRelationType"
  ? Prisma.ClientRelationTypeCreateInput
  : T extends "Salle"
  ? Prisma.SalleCreateInput
  : T extends "Activity"
  ? Prisma.ActivityCreateInput
  : T extends "Restaurant"
  ? Prisma.RestaurantCreateInput
  : T extends "RestaurantRoom"
  ? Prisma.RestaurantRoomCreateInput
  : T extends "RoomPrice"
  ? Prisma.RoomPriceCreateInput
  : T extends "RoomType"
  ? Prisma.RoomTypeCreateInput
  : T extends "RoomAvailability"
  ? Prisma.RoomAvailabilityCreateInput
  : T extends "AllotmentCompany"
  ? Prisma.AllotmentCompanyCreateInput
  : never;

type UpdateInput<T extends ModelName> = T extends "User"
  ? Prisma.UserUpdateInput
  : T extends "Client"
  ? Prisma.ClientUpdateInput
  : T extends "Flight"
  ? Prisma.FlightUpdateInput
  : T extends "Product"
  ? Prisma.ProductUpdateInput
  : T extends "Subscription"
  ? Prisma.SubscriptionUpdateInput
  : T extends "Document"
  ? Prisma.DocumentUpdateInput
  : T extends "Company"
  ? Prisma.CompanyUpdateInput
  : T extends "CommercialAction"
  ? Prisma.CommercialActionUpdateInput
  : T extends "Feature"
  ? Prisma.FeatureUpdateInput
  : T extends "ProductUsage"
  ? Prisma.ProductUsageUpdateInput
  : T extends "SecondaryAddress"
  ? Prisma.SecondaryAddressUpdateInput
  : T extends "CommercialFollowUp"
  ? Prisma.CommercialFollowUpUpdateInput
  : T extends "PayerLink"
  ? Prisma.PayerLinkUpdateInput
  : T extends "KeyValue"
  ? Prisma.KeyValueUpdateInput
  : T extends "AppFeature"
  ? Prisma.AppFeatureUpdateInput
  : T extends "UserFeature"
  ? Prisma.UserFeatureUpdateInput
  : T extends "Organization"
  ? Prisma.OrganizationUpdateInput
  : T extends "Settings"
  ? Prisma.SettingsUpdateInput
  : T extends "SettingValue_roomType"
  ? Prisma.SettingValue_roomTypeUpdateInput
  : T extends "SettingValue_variousInfosHosting"
  ? Prisma.SettingValue_variousInfosHostingUpdateInput
  : T extends "SettingValue_personnelJobTypes"
  ? Prisma.SettingValue_personnelJobTypesUpdateInput
  : T extends "SettingValue_Reference"
  ? Prisma.SettingValue_ReferenceUpdateInput
  : T extends "OauthAccount"
  ? Prisma.OauthAccountUpdateInput
  : T extends "MagicLink"
  ? Prisma.MagicLinkUpdateInput
  : T extends "Session"
  ? Prisma.SessionUpdateInput
  : T extends "AgeType"
  ? Prisma.AgeTypeUpdateInput
  : T extends "HostingAgeType"
  ? Prisma.HostingAgeTypeUpdateInput
  : T extends "ClientRelationType"
  ? Prisma.ClientRelationTypeUpdateInput
  : T extends "Salle"
  ? Prisma.SalleUpdateInput
  : T extends "Activity"
  ? Prisma.ActivityUpdateInput
  : T extends "Restaurant"
  ? Prisma.RestaurantUpdateInput
  : T extends "RestaurantRoom"
  ? Prisma.RestaurantRoomUpdateInput
  : T extends "RoomPrice"
  ? Prisma.RoomPriceUpdateInput
  : T extends "RoomType"
  ? Prisma.RoomTypeUpdateInput
  : T extends "RoomAvailability"
  ? Prisma.RoomAvailabilityUpdateInput
  : T extends "AllotmentCompany"
  ? Prisma.AllotmentCompanyUpdateInput
  : never;

type WhereUniqueInput<T extends ModelName> = T extends "User"
  ? Prisma.UserWhereUniqueInput
  : T extends "Client"
  ? Prisma.ClientWhereUniqueInput
  : T extends "Flight"
  ? Prisma.FlightWhereUniqueInput
  : T extends "Product"
  ? Prisma.ProductWhereUniqueInput
  : T extends "Subscription"
  ? Prisma.SubscriptionWhereUniqueInput
  : T extends "Document"
  ? Prisma.DocumentWhereUniqueInput
  : T extends "Company"
  ? Prisma.CompanyWhereUniqueInput
  : T extends "CommercialAction"
  ? Prisma.CommercialActionWhereUniqueInput
  : T extends "Feature"
  ? Prisma.FeatureWhereUniqueInput
  : T extends "ProductUsage"
  ? Prisma.ProductUsageWhereUniqueInput
  : T extends "SecondaryAddress"
  ? Prisma.SecondaryAddressWhereUniqueInput
  : T extends "CommercialFollowUp"
  ? Prisma.CommercialFollowUpWhereUniqueInput
  : T extends "PayerLink"
  ? Prisma.PayerLinkWhereUniqueInput
  : T extends "KeyValue"
  ? Prisma.KeyValueWhereUniqueInput
  : T extends "AppFeature"
  ? Prisma.AppFeatureWhereUniqueInput
  : T extends "UserFeature"
  ? Prisma.UserFeatureWhereUniqueInput
  : T extends "Organization"
  ? Prisma.OrganizationWhereUniqueInput
  : T extends "Settings"
  ? Prisma.SettingsWhereUniqueInput
  : T extends "SettingValue_roomType"
  ? Prisma.SettingValue_roomTypeWhereUniqueInput
  : T extends "SettingValue_variousInfosHosting"
  ? Prisma.SettingValue_variousInfosHostingWhereUniqueInput
  : T extends "SettingValue_personnelJobTypes"
  ? Prisma.SettingValue_personnelJobTypesWhereUniqueInput
  : T extends "SettingValue_Reference"
  ? Prisma.SettingValue_ReferenceWhereUniqueInput
  : T extends "OauthAccount"
  ? Prisma.OauthAccountWhereUniqueInput
  : T extends "MagicLink"
  ? Prisma.MagicLinkWhereUniqueInput
  : T extends "Session"
  ? Prisma.SessionWhereUniqueInput
  : T extends "AgeType"
  ? Prisma.AgeTypeWhereUniqueInput
  : T extends "HostingAgeType"
  ? Prisma.HostingAgeTypeWhereUniqueInput
  : T extends "ClientRelationType"
  ? Prisma.ClientRelationTypeWhereUniqueInput
  : T extends "Salle"
  ? Prisma.SalleWhereUniqueInput
  : T extends "Activity"
  ? Prisma.ActivityWhereUniqueInput
  : T extends "Restaurant"
  ? Prisma.RestaurantWhereUniqueInput
  : T extends "RestaurantRoom"
  ? Prisma.RestaurantRoomWhereUniqueInput
  : T extends "RoomPrice"
  ? Prisma.RoomPriceWhereUniqueInput
  : T extends "RoomType"
  ? Prisma.RoomTypeWhereUniqueInput
  : T extends "RoomAvailability"
  ? Prisma.RoomAvailabilityWhereUniqueInput
  : T extends "AllotmentCompany"
  ? Prisma.AllotmentCompanyWhereUniqueInput
  : never;

type ModelResult<T extends ModelName> = T extends "User"
  ? Prisma.UserGetPayload<{}>
  : T extends "Client"
  ? Prisma.ClientGetPayload<{}>
  : T extends "Flight"
  ? Prisma.FlightGetPayload<{}>
  : T extends "Product"
  ? Prisma.ProductGetPayload<{}>
  : T extends "Subscription"
  ? Prisma.SubscriptionGetPayload<{}>
  : T extends "Document"
  ? Prisma.DocumentGetPayload<{}>
  : T extends "Company"
  ? Prisma.CompanyGetPayload<{}>
  : T extends "CommercialAction"
  ? Prisma.CommercialActionGetPayload<{}>
  : T extends "Feature"
  ? Prisma.FeatureGetPayload<{}>
  : T extends "ProductUsage"
  ? Prisma.ProductUsageGetPayload<{}>
  : T extends "SecondaryAddress"
  ? Prisma.SecondaryAddressGetPayload<{}>
  : T extends "CommercialFollowUp"
  ? Prisma.CommercialFollowUpGetPayload<{}>
  : T extends "PayerLink"
  ? Prisma.PayerLinkGetPayload<{}>
  : T extends "KeyValue"
  ? Prisma.KeyValueGetPayload<{}>
  : T extends "AppFeature"
  ? Prisma.AppFeatureGetPayload<{}>
  : T extends "UserFeature"
  ? Prisma.UserFeatureGetPayload<{}>
  : T extends "Organization"
  ? Prisma.OrganizationGetPayload<{}>
  : T extends "Settings"
  ? Prisma.SettingsGetPayload<{}>
  : T extends "SettingValue_roomType"
  ? Prisma.SettingValue_roomTypeGetPayload<{}>
  : T extends "SettingValue_variousInfosHosting"
  ? Prisma.SettingValue_variousInfosHostingGetPayload<{}>
  : T extends "SettingValue_personnelJobTypes"
  ? // @ts-ignore
    Prisma.SettingValue_personnelJobTypesGetPayload<{}>
  : T extends "SettingValue_Reference"
  ? Prisma.SettingValue_ReferenceGetPayload<{}>
  : T extends "OauthAccount"
  ? Prisma.OauthAccountGetPayload<{}>
  : T extends "MagicLink"
  ? Prisma.MagicLinkGetPayload<{}>
  : T extends "Session"
  ? Prisma.SessionGetPayload<{}>
  : T extends "AgeType"
  ? Prisma.AgeTypeGetPayload<{}>
  : T extends "HostingAgeType"
  ? Prisma.HostingAgeTypeGetPayload<{}>
  : T extends "ClientRelationType"
  ? Prisma.ClientRelationTypeGetPayload<{}>
  : T extends "Salle"
  ? Prisma.SalleGetPayload<{}>
  : T extends "Activity"
  ? Prisma.ActivityGetPayload<{}>
  : T extends "Restaurant"
  ? Prisma.RestaurantGetPayload<{}>
  : T extends "RestaurantRoom"
  ? Prisma.RestaurantRoomGetPayload<{}>
  : T extends "RoomPrice"
  ? Prisma.RoomPriceGetPayload<{}>
  : T extends "RoomType"
  ? Prisma.RoomTypeGetPayload<{}>
  : T extends "RoomAvailability"
  ? Prisma.RoomAvailabilityGetPayload<{}>
  : T extends "AllotmentCompany"
  ? Prisma.AllotmentCompanyGetPayload<{}>
  : never;

interface MutationOptions<T extends ModelName> {
  include?: Record<string, boolean>;
  select?: Record<string, boolean>;
}

interface CreateMutationParams<T extends ModelName> {
  tableName: T;
  operation: "create";
  data: CreateInput<T>;
  options?: MutationOptions<T>;
}

interface UpdateMutationParams<T extends ModelName> {
  tableName: T;
  operation: "update";
  where: WhereUniqueInput<T>;
  data: UpdateInput<T>;
  options?: MutationOptions<T>;
}

interface DeleteMutationParams<T extends ModelName> {
  tableName: T;
  operation: "delete";
  where: WhereUniqueInput<T>;
}

interface UpsertMutationParams<T extends ModelName> {
  tableName: T;
  operation: "upsert";
  where: WhereUniqueInput<T>;
  create: CreateInput<T>;
  update: UpdateInput<T>;
  options?: MutationOptions<T>;
}

type MutationParams<T extends ModelName> =
  | CreateMutationParams<T>
  | UpdateMutationParams<T>
  | DeleteMutationParams<T>
  | UpsertMutationParams<T>;

export class MutationManager {
  private client: PrismaClient;

  constructor(client: PrismaClient = prisma) {
    this.client = client;
  }

  async execute<T extends ModelName>(
    params: MutationParams<T>
  ): Promise<ModelResult<T> | null> {
    try {
      const { tableName, operation } = params;
      const model = this.getModel(tableName);

      switch (operation) {
        case "create":
          return await this.handleCreate(
            model,
            params as CreateMutationParams<T>
          );
        case "update":
          return await this.handleUpdate(
            model,
            params as UpdateMutationParams<T>
          );
        case "delete":
          return await this.handleDelete(
            model,
            params as DeleteMutationParams<T>
          );
        case "upsert":
          return await this.handleUpsert(
            model,
            params as UpsertMutationParams<T>
          );
        default:
          throw new Error(`Operation ${operation} not supported`);
      }
    } catch (error) {
      throw new Error(
        `Mutation failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async executeTransaction<T extends ModelName>(
    mutations: MutationParams<T>[]
  ): Promise<(ModelResult<T> | null)[]> {
    try {
      return await this.client.$transaction(async (tx) => {
        const results: (ModelResult<T> | null)[] = [];

        for (const mutation of mutations) {
          const tempManager = new MutationManager(tx as PrismaClient);
          const result = await tempManager.execute(mutation);
          results.push(result);
        }

        return results;
      });
    } catch (error) {
      throw new Error(
        `Transaction failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private getModel(tableName: ModelName) {
    const modelMap = {
      User: this.client.user,
      Client: this.client.client,
      Flight: this.client.flight,
      Product: this.client.product,
      Subscription: this.client.subscription,
      Document: this.client.document,
      Company: this.client.company,
      CommercialAction: this.client.commercialAction,
      Feature: this.client.feature,
      ProductUsage: this.client.productUsage,
      SecondaryAddress: this.client.secondaryAddress,
      CommercialFollowUp: this.client.commercialFollowUp,
      PayerLink: this.client.payerLink,
      KeyValue: this.client.keyValue,
      AppFeature: this.client.appFeature,
      UserFeature: this.client.userFeature,
      Organization: this.client.organization,
      Settings: this.client.settings,
      SettingValue_roomType: this.client.settingValue_roomType,
      SettingValue_variousInfosHosting:
        this.client.settingValue_variousInfosHosting,
      SettingValue_personnelJobTypes:
        this.client.settingValue_personnelJobTypes,
      SettingValue_Reference: this.client.settingValue_Reference,
      OauthAccount: this.client.oauthAccount,
      MagicLink: this.client.magicLink,
      Session: this.client.session,
      AgeType: this.client.ageType,
      HostingAgeType: this.client.hostingAgeType,
      ClientRelationType: this.client.clientRelationType,
      Salle: this.client.salle,
      Activity: this.client.activity,
      Restaurant: this.client.restaurant,
      RestaurantRoom: this.client.restaurantRoom,
      RoomPrice: this.client.roomPrice,
      RoomType: this.client.roomType,
      RoomAvailability: this.client.roomAvailability,
      AllotmentCompany: this.client.allotmentCompany,
    } as const;

    const model = modelMap[tableName];
    if (!model) {
      throw new Error(`Model ${tableName} not found`);
    }
    return model;
  }

  private async handleCreate<T extends ModelName>(
    model: ReturnType<typeof this.getModel>,
    params: CreateMutationParams<T>
  ): Promise<ModelResult<T>> {
    const { data, options } = params;
    const createOptions = this.buildQueryOptions(options);

    return await (model as any).create({
      data,
      ...createOptions,
    });
  }

  private async handleUpdate<T extends ModelName>(
    model: ReturnType<typeof this.getModel>,
    params: UpdateMutationParams<T>
  ): Promise<ModelResult<T>> {
    const { where, data, options } = params;
    const updateOptions = this.buildQueryOptions(options);

    return await (model as any).update({
      where,
      data,
      ...updateOptions,
    });
  }

  private async handleDelete<T extends ModelName>(
    model: ReturnType<typeof this.getModel>,
    params: DeleteMutationParams<T>
  ): Promise<ModelResult<T>> {
    const { where } = params;

    return await (model as any).delete({
      where,
    });
  }

  private async handleUpsert<T extends ModelName>(
    model: ReturnType<typeof this.getModel>,
    params: UpsertMutationParams<T>
  ): Promise<ModelResult<T>> {
    const { where, create, update, options } = params;
    const upsertOptions = this.buildQueryOptions(options);

    return await (model as any).upsert({
      where,
      create,
      update,
      ...upsertOptions,
    });
  }

  private buildQueryOptions(options?: MutationOptions<ModelName>) {
    if (!options) return {};

    const queryOptions: Record<string, any> = {};

    if (options.include) {
      queryOptions.include = options.include;
    }

    if (options.select) {
      queryOptions.select = options.select;
    }

    return queryOptions;
  }
}

export const mutationManager = new MutationManager();
