import React from "react";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import ProductCard from "./ProductCard";
import { ProductSelectorModalProps } from "./types";
import { useProductCategories } from "@/hooks/organigram/useProductCategories";

export default function ProductSelectorModal({
  isOpen,
  onClose,
  onSelectProduct,
  direction,
  onDirectionChange,
}: ProductSelectorModalProps) {
  const { categories } = useProductCategories();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <BlockTitle
          color="#EF6D00"
          classNames={{
            title: "text-white",
            container: "pb-0",
            content: "p-0",
          }}
          title="Créer une étape"
          rightElementOutside={
            <div className="flex items-center gap-8">
              <LabelBlock
                label="ALLER"
                className={{
                  label: "bg-[#F97316] after:bg-[#F97316] text-white",
                }}
              >
                <Input
                  type="checkbox"
                  id="modal-aller"
                  checked={direction.aller}
                  onChange={() => onDirectionChange("aller")}
                  className="form-checkbox h-5 w-5 text-blue-600 cursor-pointer"
                />
              </LabelBlock>
              <LabelBlock
                label="RETOUR"
                className={{
                  label: "bg-primary after:bg-primary text-white",
                }}
              >
                <Input
                  type="checkbox"
                  id="modal-retour"
                  checked={direction.retour}
                  onChange={() => onDirectionChange("retour")}
                  className="form-checkbox h-5 w-5 text-blue-600 cursor-pointer"
                />
              </LabelBlock>
            </div>
          }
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
              onClick={() => onSelectProduct(category.id)}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}