import React from "react";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import ProductCard from "./ProductCard";
import { ProductSelectorModalProps } from "./types";
import { useProductCategories } from "@/hooks/organigram/useProductCategories";

export default function ProductSelectorModal({
  isOpen,
  onClose,
  onSelectProduct,
}: ProductSelectorModalProps) {
  const { categories } = useProductCategories();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      classNames={{
        content: "max-w-[55rem]",
      }}
      title={
        <BlockTitle
          color="#EF6D00"
          classNames={{
            title: "text-white",
            container: "pb-0",
            content: "p-0",
          }}
          title="Créer une étape"
        />
      }
    >
      <div className="p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-6">
          Sélectionnez le type de produit à ajouter
        </h3>

        <div className="grid grid-cols-3 gap-4">
          {categories.map((category) => (
            <ProductCard
              key={category.id}
              id={category.id}
              label={category.label}
              icon={category.icon}
              options={category.options}
              onClick={(subType) => onSelectProduct(category.id, subType)}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}
