import { z } from "zod";

const locationFields = {
  address: z.string().optional().default(""),
  locationType: z.enum(["manual", "map"]).default("manual"),
  lat: z.number().nullable().optional(),
  long: z.number().nullable().optional(),
};

function validateMapCoordinates(
  data: { locationType: "manual" | "map"; lat?: number | null; long?: number | null },
  ctx: z.RefinementCtx,
) {
  if (data.locationType === "map" && (data.lat == null || data.long == null)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["address"],
      message: "Veuillez sélectionner un emplacement sur la carte",
    });
  }
}

export const createSupplierSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    contact: z.string().min(1, "Le contact est requis"),
    ...locationFields,
  })
  .superRefine(validateMapCoordinates);

export type CreateSupplierFormData = z.infer<typeof createSupplierSchema>;

export const updateSupplierSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    contact: z.string().min(1, "Le contact est requis"),
    ...locationFields,
  })
  .superRefine(validateMapCoordinates);

export type UpdateSupplierFormData = z.infer<typeof updateSupplierSchema>;
