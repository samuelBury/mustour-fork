"use client";

import { useState, useCallback } from "react";
import Card from "@/components/ui/Card";
import { Icon } from "@iconify/react";
import { Modal } from "@/components/ui/Modal";
import { useRouter } from "next/navigation";
import { Role } from "@/types/auth";
import { FEATURES, FEATURES_LABELS } from "@/app/constants/data";
import { toast } from "@/components/ui/use-toast";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import useSWR from "swr";

// Server actions
import {
  getUsers,
  getOrganizations,
  createUser,
  updateUser,
  deleteUser,
  getUserFeatures,
  updateUserFeatures,
  initializeFeatures,
  createOrganization,
} from "@/actions/user.actions";
import { $Enums } from "@prisma/client";

// Schémas de validation
const userFormSchema = z.object({
  email: z.string().email("Email invalide"),
  name: z.string().min(1, "Le nom est requis"),
  role: z.nativeEnum(Role),
  organizationId: z.string(),
});

const organizationFormSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
});

// Types
type UserFormValues = z.infer<typeof userFormSchema>;
type OrganizationFormValues = z.infer<typeof organizationFormSchema>;

// Interface mise à jour pour correspondre aux données Prisma
interface User {
  id: string;
  email: string;
  name: string | null;
  role: string; // Le type retourné est un string, pas directement l'enum Role
  organizationId: string | null;
  organization?: {
    id: string;
    name: string;
  };
  userFeatures?: Array<{
    appFeature: {
      key: string;
    };
  }>;
}

interface Organization {
  id: string;
  name: string;
}

// Composant pour le tableau d'utilisateurs
const UsersTable = ({
  users,
  onEdit,
  onDelete,
  onManageFeatures,
}: {
  users: User[];
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onManageFeatures: (user: User) => void;
}) => {
  if (users.length === 0) {
    return (
      <div className="py-8 text-center text-slate-500">
        Aucun utilisateur trouvé
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse table-auto">
        <thead>
          <tr>
            <th className="text-left py-3 px-4 font-medium text-slate-600">
              Nom
            </th>
            <th className="text-left py-3 px-4 font-medium text-slate-600">
              Email
            </th>
            <th className="text-left py-3 px-4 font-medium text-slate-600">
              Rôle
            </th>
            <th className="text-left py-3 px-4 font-medium text-slate-600">
              Organisation
            </th>
            <th className="text-right py-3 px-4 font-medium text-slate-600">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr
              key={user.id}
              className="border-b border-slate-100 hover:bg-slate-50"
            >
              <td className="py-3 px-4">{user.name || "-"}</td>
              <td className="py-3 px-4">{user.email}</td>
              <td className="py-3 px-4">{user.role}</td>
              <td className="py-3 px-4">{user.organization?.name || "-"}</td>
              <td className="py-3 px-4 text-right">
                <div className="flex justify-end gap-2">
                  <button
                    className="btn btn-sm btn-success p-1"
                    onClick={() => onManageFeatures(user)}
                  >
                    <Icon icon="heroicons-outline:key" width={18} height={18} />
                  </button>
                  <button
                    className="btn btn-sm btn-info p-1"
                    onClick={() => onEdit(user)}
                  >
                    <Icon
                      icon="heroicons-outline:pencil-alt"
                      width={18}
                      height={18}
                    />
                  </button>
                  <button
                    className="btn btn-sm btn-danger p-1"
                    onClick={() => onDelete(user)}
                  >
                    <Icon
                      icon="heroicons-outline:trash"
                      width={18}
                      height={18}
                    />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Modal pour la création/édition d'utilisateur
const UserFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  currentUser,
  organizations,
  canSetOrganization,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: UserFormValues) => void;
  currentUser: User | null;
  organizations: Organization[];
  canSetOrganization: boolean;
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: currentUser
      ? {
          email: currentUser.email,
          name: currentUser.name || "",
          role: currentUser.role as Role, // Conversion explicite
          organizationId: currentUser.organizationId || "",
        }
      : {
          email: "",
          name: "",
          role: Role.USER,
          organizationId: organizations.length === 1 ? organizations[0].id : "",
        },
  });

  if (!isOpen) return null;

  return (
    <Modal
      title={currentUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
      isOpen={isOpen}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit(onSubmit, (errors) => {
          console.log("errors", errors);
        })}
        className="space-y-4"
      >
        <div>
          <label htmlFor="email" className="form-label">
            Email*
          </label>
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="email@exemple.com"
                {...field}
              />
            )}
          />
          {errors.email && (
            <div className="text-danger text-sm mt-1">
              {errors.email.message}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="name" className="form-label">
            Nom*
          </label>
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <input
                id="name"
                type="text"
                className="form-control"
                placeholder="Nom de l'utilisateur"
                {...field}
              />
            )}
          />
          {errors.name && (
            <div className="text-danger text-sm mt-1">
              {errors.name.message}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="role" className="form-label">
            Rôle*
          </label>
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <select id="role" className="form-control" {...field}>
                <option value={Role.USER}>Utilisateur</option>
                <option value={Role.MANAGER}>Gestionnaire</option>
                <option value={Role.ADMIN}>Administrateur</option>
              </select>
            )}
          />
          {errors.role && (
            <div className="text-danger text-sm mt-1">
              {errors.role.message}
            </div>
          )}
        </div>

        {/* Champ organisation visible uniquement pour les admins de l'org 1 */}
        {canSetOrganization && (
          <div>
            <label htmlFor="organizationId" className="form-label">
              Organisation*
            </label>
            <Controller
              name="organizationId"
              control={control}
              render={({ field }) => (
                <select id="organizationId" className="form-control" {...field}>
                  <option value="">Sélectionner une organisation</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              )}
            />
            {errors.organizationId && (
              <div className="text-danger text-sm mt-1">
                {errors.organizationId.message}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end space-x-3 mt-6">
          <button
            type="button"
            className="btn btn-outline-dark"
            onClick={onClose}
          >
            Annuler
          </button>
          <button type="submit" className="btn btn-dark">
            Enregistrer
          </button>
        </div>
      </form>
    </Modal>
  );
};

// Modal pour la création d'une nouvelle organisation
const OrganizationFormModal = ({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: OrganizationFormValues) => void;
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationFormSchema),
    defaultValues: {
      name: "",
    },
  });

  if (!isOpen) return null;

  return (
    <Modal title="Nouvelle organisation" isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="name" className="form-label">
            Nom de l'organisation*
          </label>
          <input
            id="name"
            type="text"
            className="form-control"
            placeholder="Nom de l'organisation"
            {...register("name")}
          />
          {errors.name && (
            <div className="text-danger text-sm mt-1">
              {errors.name.message}
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-3 mt-6">
          <button
            type="button"
            className="btn btn-outline-dark"
            onClick={onClose}
          >
            Annuler
          </button>
          <button type="submit" className="btn btn-dark">
            Créer
          </button>
        </div>
      </form>
    </Modal>
  );
};

// Modal pour la gestion des features
const FeaturesModal = ({
  isOpen,
  onClose,
  onSubmit,
  user,
  features,
  allFeatures,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (features: string[]) => void;
  user: User | null;
  features: string[];
  allFeatures: typeof FEATURES;
}) => {
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(features);

  const handleFeatureChange = (feature: string) => {
    setSelectedFeatures((prev) => {
      if (prev.includes(feature)) {
        return prev.filter((f) => f !== feature);
      } else {
        return [...prev, feature];
      }
    });
  };

  const handleToggleAllFeatures = () => {
    if (selectedFeatures.length === Object.keys(allFeatures).length) {
      setSelectedFeatures([]);
    } else {
      setSelectedFeatures(Object.values(allFeatures));
    }
  };

  const handleSubmitFeatures = () => {
    onSubmit(selectedFeatures);
  };

  if (!isOpen || !user) return null;

  return (
    <Modal title="Gestion des permissions" isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4">
        <div className="mb-6">
          <p className="font-medium text-slate-700">
            Permissions pour {user.name || user.email}
          </p>
        </div>

        <div className="border-b pb-3 mb-3">
          <label className="inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="form-checkbox"
              checked={
                selectedFeatures.length === Object.keys(allFeatures).length
              }
              onChange={handleToggleAllFeatures}
            />
            <span className="text-slate-800 font-medium ml-2">
              Tout sélectionner / désélectionner
            </span>
          </label>
        </div>

        <div className="space-y-3">
          {Object.entries(allFeatures).map(([key, value]) => (
            <div key={key} className="flex items-center">
              <label className="inline-flex items-center cursor-pointer flex-grow">
                <input
                  type="checkbox"
                  className="form-checkbox"
                  checked={selectedFeatures.includes(value)}
                  onChange={() => handleFeatureChange(value)}
                />
                <span className="text-slate-600 ml-2">
                  {FEATURES_LABELS[value] || value}
                </span>
              </label>
            </div>
          ))}
        </div>

        <div className="flex justify-end space-x-3 mt-6">
          <button
            type="button"
            className="btn btn-outline-dark"
            onClick={onClose}
          >
            Annuler
          </button>
          <button
            type="button"
            className="btn btn-dark"
            onClick={handleSubmitFeatures}
          >
            Enregistrer
          </button>
        </div>
      </div>
    </Modal>
  );
};

// Modal de confirmation de suppression
const DeleteConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  user,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  user: User | null;
}) => {
  if (!isOpen || !user) return null;

  return (
    <Modal title="Confirmer la suppression" isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4">
        <p>Êtes-vous sûr de vouloir supprimer cet utilisateur?</p>
        <p className="font-medium text-slate-900">{user.name || user.email}</p>
        <p className="text-red-500 text-sm">Cette action est irréversible.</p>

        <div className="flex justify-end space-x-3 mt-6">
          <button
            type="button"
            className="btn btn-outline-dark"
            onClick={onClose}
          >
            Annuler
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            Supprimer
          </button>
        </div>
      </div>
    </Modal>
  );
};

// Hook personnalisé pour la gestion des données utilisateurs
const useUserManagement = () => {
  const router = useRouter();
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [featuresModalOpen, setFeaturesModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userFeatures, setUserFeatures] = useState<string[]>([]);

  // Initialiser les features
  useSWR("initialize", initializeFeatures);

  // Utilisation de SWR pour la gestion des données
  const {
    data: usersData,
    error: usersError,
    mutate: mutateUsers,
  } = useSWR("users", getUsers);

  const {
    data: orgData,
    error: orgError,
    mutate: mutateOrgs,
  } = useSWR("organizations", getOrganizations);

  // Typages sécurisés pour les données
  const users: User[] = (usersData?.users || []) as User[];
  const organizations: Organization[] = (orgData?.organizations ||
    []) as Organization[];
  const isOrgOne = usersData?.canSetOrganization || false;
  const isLoading = !usersData && !usersError;

  // Handlers pour les modales
  const handleOpenUserModal = useCallback((user: User | null = null) => {
    setCurrentUser(user);
    setUserModalOpen(true);
  }, []);

  const handleOpenOrgModal = useCallback(() => {
    setOrgModalOpen(true);
  }, []);

  const handleOpenFeaturesModal = useCallback(async (user: User) => {
    setCurrentUser(user);
    try {
      const result = await getUserFeatures(user.id);
      if (result.error) {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
      } else if (result.features) {
        setUserFeatures(result.features);
        setFeaturesModalOpen(true);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des features:", error);
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors du chargement des features",
        variant: "destructive",
      });
    }
  }, []);

  const handleOpenDeleteModal = useCallback((user: User) => {
    setCurrentUser(user);
    setDeleteModalOpen(true);
  }, []);

  // Handlers pour le formulaire
  const handleSubmitUser = useCallback(
    async (data: UserFormValues) => {
      try {
        let result:
          | { error: string; user?: undefined }
          | {
              user: {
                id: string;
                email: string;
                isEmailVerified: boolean;
                profilePictureUrl: string | null;
                stripeCustomerId: string | null;
                priceId: string | null;
                name: string | null;
                nextQuotaRenewalDate: Date | null;
                subscriptionDate: Date | null;
                subscriptionId: string | null;
                organizationId: string | null;
                role: $Enums.Role;
                passwordHash: string | null;
              };
              error?: undefined;
            };
        if (currentUser) {
          result = await updateUser({
            id: currentUser.id,
            ...data,
          });
        } else {
          result = await createUser(data);
        }

        if (result.error) {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Succès",
            description: currentUser
              ? "Utilisateur mis à jour avec succès"
              : "Utilisateur créé avec succès",
          });
          router.refresh();
          mutateUsers();
        }
        setUserModalOpen(false);
      } catch (error) {
        console.error("Erreur lors de la soumission du formulaire:", error);
        toast({
          title: "Erreur",
          description:
            "Une erreur est survenue lors de la soumission du formulaire",
          variant: "destructive",
        });
      }
    },
    [currentUser, router, mutateUsers]
  );

  const handleSubmitOrg = useCallback(
    async (data: OrganizationFormValues) => {
      try {
        const result = await createOrganization(data);
        if (result.error) {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Succès",
            description: "Organisation créée avec succès",
          });
          router.refresh();
          // Mettre à jour les organisations et les utilisateurs
          mutateOrgs();
          mutateUsers();
        }
        setOrgModalOpen(false);
      } catch (error) {
        console.error("Erreur lors de la création de l'organisation:", error);
        toast({
          title: "Erreur",
          description:
            "Une erreur est survenue lors de la création de l'organisation",
          variant: "destructive",
        });
      }
    },
    [router, mutateOrgs, mutateUsers]
  );

  const handleDeleteUser = useCallback(async () => {
    if (!currentUser) return;

    try {
      const result = await deleteUser(currentUser.id);
      if (result.error) {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Succès",
          description: "Utilisateur supprimé avec succès",
        });
        router.refresh();
        mutateUsers();
      }
      setDeleteModalOpen(false);
    } catch (error) {
      console.error("Erreur lors de la suppression de l'utilisateur:", error);
      toast({
        title: "Erreur",
        description:
          "Une erreur est survenue lors de la suppression de l'utilisateur",
        variant: "destructive",
      });
    }
  }, [currentUser, router, mutateUsers]);

  const handleSubmitFeatures = useCallback(
    async (features: string[]) => {
      if (!currentUser) return;

      try {
        const result = await updateUserFeatures({
          userId: currentUser.id,
          features,
        });

        if (result.error) {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Succès",
            description: "Permissions mises à jour avec succès",
          });
          router.refresh();
          mutateUsers();
        }
        setFeaturesModalOpen(false);
      } catch (error) {
        console.error("Erreur lors de la mise à jour des permissions:", error);
        toast({
          title: "Erreur",
          description:
            "Une erreur est survenue lors de la mise à jour des permissions",
          variant: "destructive",
        });
      }
    },
    [currentUser, router, mutateUsers]
  );

  return {
    users,
    organizations,
    isOrgOne,
    isLoading,
    usersError,
    orgError,
    userModalOpen,
    featuresModalOpen,
    deleteModalOpen,
    orgModalOpen,
    currentUser,
    userFeatures,
    handleOpenUserModal,
    handleOpenFeaturesModal,
    handleOpenDeleteModal,
    handleOpenOrgModal,
    handleSubmitUser,
    handleSubmitFeatures,
    handleDeleteUser,
    handleSubmitOrg,
    setUserModalOpen,
    setFeaturesModalOpen,
    setDeleteModalOpen,
    setOrgModalOpen,
  };
};

// Composant principal refactorisé
const UserManagement = () => {
  const {
    users,
    organizations,
    isOrgOne,
    isLoading,
    usersError,
    userModalOpen,
    featuresModalOpen,
    deleteModalOpen,
    orgModalOpen,
    currentUser,
    userFeatures,
    handleOpenUserModal,
    handleOpenFeaturesModal,
    handleOpenDeleteModal,
    handleOpenOrgModal,
    handleSubmitUser,
    handleSubmitFeatures,
    handleDeleteUser,
    handleSubmitOrg,
    setUserModalOpen,
    setFeaturesModalOpen,
    setDeleteModalOpen,
    setOrgModalOpen,
  } = useUserManagement();

  // Affichage des erreurs
  if (usersError) {
    return (
      <div className="text-center text-red-500 p-4">
        Une erreur est survenue lors du chargement des données.
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h4 className="font-medium lg:text-2xl text-xl capitalize text-slate-900 inline-block ltr:pr-4 rtl:pl-4">
          Gestion des utilisateurs
        </h4>
        <div className="flex gap-2">
          {isOrgOne && (
            <button
              className="btn btn-info flex items-center gap-2"
              onClick={handleOpenOrgModal}
            >
              <Icon icon="heroicons-outline:office-building" />
              <span>Nouvelle organisation</span>
            </button>
          )}
          <button
            className="btn btn-dark flex items-center gap-2"
            onClick={() => handleOpenUserModal(null)}
          >
            <Icon icon="heroicons-outline:plus" />
            <span>Nouvel utilisateur</span>
          </button>
        </div>
      </div>

      <Card
        title=""
        subtitle=""
        headerslot={<div></div>}
        noborder={false}
        className="bg-white"
      >
        <div className="p-5">
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <span className="animate-spin">
                <Icon icon="heroicons-outline:refresh" width={24} height={24} />
              </span>
            </div>
          ) : (
            <UsersTable
              users={users}
              onEdit={handleOpenUserModal}
              onDelete={handleOpenDeleteModal}
              onManageFeatures={handleOpenFeaturesModal}
            />
          )}
        </div>
      </Card>

      {/* Modales */}
      {userModalOpen && (
        <UserFormModal
          isOpen={userModalOpen}
          onClose={() => setUserModalOpen(false)}
          onSubmit={handleSubmitUser}
          currentUser={currentUser}
          organizations={organizations}
          canSetOrganization={isOrgOne}
        />
      )}

      {orgModalOpen && (
        <OrganizationFormModal
          isOpen={orgModalOpen}
          onClose={() => setOrgModalOpen(false)}
          onSubmit={handleSubmitOrg}
        />
      )}

      {featuresModalOpen && (
        <FeaturesModal
          isOpen={featuresModalOpen}
          onClose={() => setFeaturesModalOpen(false)}
          onSubmit={handleSubmitFeatures}
          user={currentUser}
          features={userFeatures}
          allFeatures={FEATURES}
        />
      )}

      {deleteModalOpen && (
        <DeleteConfirmationModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={handleDeleteUser}
          user={currentUser}
        />
      )}
    </div>
  );
};

export default UserManagement;
