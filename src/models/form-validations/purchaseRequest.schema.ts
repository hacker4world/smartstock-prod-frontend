import { z } from "zod";

export const purchaseRequestItemSchema = z.object({
  productId: z.coerce
    .number({
      required_error: "Le produit est requis",
      invalid_type_error: "Le produit est requis",
    })
    .min(1, "Le produit est requis"),
  desiredStock: z
    .string()
    .min(1, "Le stock souhaité est requis")
    .regex(/^[1-9]\d*$/, "La quantité doit être un nombre entier positif"),
});

export const createPurchaseRequestSchema = z.object({
  date: z.string().min(1, "La date est requise"),
  observation: z.string().optional(),
  purchaseRequestItems: z
    .array(purchaseRequestItemSchema)
    .min(1, "Au moins un produit est requis"),
});

export type PurchaseRequestItemFormData = z.infer<
  typeof purchaseRequestItemSchema
>;
export type CreatePurchaseRequestFormData = z.infer<
  typeof createPurchaseRequestSchema
>;
