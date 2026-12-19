import { z } from "zod";

export const returnItemSchema = z.object({
  productId: z.coerce
    .number({
      required_error: "Le produit est requis",
      invalid_type_error: "Le produit est requis",
    })
    .min(1, "Le produit est requis"),
  returnedStock: z
    .string()
    .min(1, "Le stock retourné est requis")
    .regex(/^[1-9]\d*$/, "Le stock retourné doit être un nombre entier positif"),
  reason: z.string().min(1, "Le motif du retour est requis"),
  customReason: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.reason === "autre") {
    const custom = data.customReason?.trim() ?? "";
    if (!custom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Veuillez préciser la raison du retour",
        path: ["customReason"],
      });
    } else if (custom.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La raison doit contenir au moins 3 caractères",
        path: ["customReason"],
      });
    }
  }
});

export const createReturnSchema = z.object({
  date: z.string().min(1, "La date est requise"),
  observation: z.string().optional(),
  constructionSiteId: z.coerce
    .number({
      required_error: "Le chantier est requis",
      invalid_type_error: "Le chantier est requis",
    })
    .min(1, "Le chantier est requis"),
  returnItems: z
    .array(returnItemSchema)
    .min(1, "Au moins un produit est requis"),
});

export type ReturnItemFormData = z.infer<typeof returnItemSchema>;
export type CreateReturnFormData = z.infer<typeof createReturnSchema>;
