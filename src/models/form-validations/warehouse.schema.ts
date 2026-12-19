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

export const createWarehouseSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    ...locationFields,
  })
  .superRefine(validateMapCoordinates);

export type CreateWarehouseFormData = z.infer<typeof createWarehouseSchema>;

export const updateWarehouseSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    ...locationFields,
  })
  .superRefine(validateMapCoordinates);

export type UpdateWarehouseFormData = z.infer<typeof updateWarehouseSchema>;
