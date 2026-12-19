import { z } from "zod";

export const createTvaSchema = z.object({
  amount: z
    .number({ invalid_type_error: "Le taux de TVA est requis" })
    .min(0, "Le taux de TVA ne peut pas être négatif")
    .max(100, "Le taux de TVA ne peut pas dépasser 100"),
});

export type CreateTvaFormData = z.infer<typeof createTvaSchema>;

export const updateTvaSchema = z.object({
  amount: z
    .number({ invalid_type_error: "Le taux de TVA est requis" })
    .min(0, "Le taux de TVA ne peut pas être négatif")
    .max(100, "Le taux de TVA ne peut pas dépasser 100"),
});

export type UpdateTvaFormData = z.infer<typeof updateTvaSchema>;
