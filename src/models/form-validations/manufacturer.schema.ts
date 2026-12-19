import { z } from "zod";

const locationFields = {
  address: z.string().min(1, "L'adresse est requise"),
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

export const createManufacturerSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    ...locationFields,
    contact: z.string().min(1, "Le contact est requis"),
  })
  .superRefine(validateMapCoordinates);

export type CreateManufacturerFormData = z.infer<
  typeof createManufacturerSchema
>;

export const updateManufacturerSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    ...locationFields,
    contact: z.string().min(1, "Le contact est requis"),
  })
  .superRefine(validateMapCoordinates);

export type UpdateManufacturerFormData = z.infer<
  typeof updateManufacturerSchema
>;
