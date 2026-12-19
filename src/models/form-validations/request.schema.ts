import { z } from "zod";

export const requestItemSchema = z.object({
  productId: z.coerce
    .number({
      required_error: "Le produit est requis",
      invalid_type_error: "Le produit est requis",
    })
    .min(1, "Le produit est requis"),
  requestedStock: z
    .string()
    .min(1, "La quantité demandée est requise")
    .regex(/^[1-9]\d*$/, "La quantité doit être un nombre entier positif"),
});

export const createRequestSchema = z.object({
  date: z.string().min(1, "La date est requise"),
  observation: z.string().optional(),
  constructionSiteId: z.coerce
    .number({
      required_error: "Le chantier est requis",
      invalid_type_error: "Le chantier est requis",
    })
    .min(1, "Le chantier est requis"),
  requestItems: z
    .array(requestItemSchema)
    .min(1, "Au moins un produit est requis"),
});

export type RequestItemFormData = z.infer<typeof requestItemSchema>;
export type CreateRequestFormData = z.infer<typeof createRequestSchema>;
