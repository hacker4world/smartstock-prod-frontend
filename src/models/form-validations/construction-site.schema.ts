import { z } from "zod";

const locationFields = {
  address: z.string().min(1, "L'adresse est requise"),
  locationType: z.enum(["manual", "map"]).default("manual"),
  lat: z.number().nullable().optional(),
  long: z.number().nullable().optional(),
};

const managerFields = {
  managerIds: z
    .array(z.number())
    .min(1, "Sélectionnez au moins un responsable"),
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

export const createSiteSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    ...locationFields,
    ...managerFields,
  })
  .superRefine(validateMapCoordinates);

export type CreateSiteFormData = z.infer<typeof createSiteSchema>;

export const updateSiteSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    ...locationFields,
    ...managerFields,
  })
  .superRefine(validateMapCoordinates);

export type UpdateSiteFormData = z.infer<typeof updateSiteSchema>;
