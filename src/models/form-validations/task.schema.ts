import { z } from "zod";

const todayISO = () => new Date().toISOString().slice(0, 10);

export const createTaskSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  description: z.string().optional(),
  deadline: z
    .string()
    .min(1, "La date limite est requise")
    .refine((value) => value >= todayISO(), {
      message: "La date limite ne peut pas être dans le passé",
    }),
});

export type CreateTaskFormData = z.infer<typeof createTaskSchema>;
