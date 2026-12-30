import { z } from "zod";

const todayISO = () => new Date().toISOString().slice(0, 10);

export const createTaskSchema = z
  .object({
    name: z.string().min(1, "Le nom est requis"),
    description: z.string().optional(),
    startDate: z.string().min(1, "La date de début est requise"),
    deadline: z
      .string()
      .min(1, "La date limite est requise")
      .refine((value) => value >= todayISO(), {
        message: "La date limite ne peut pas être dans le passé",
      }),
    projectId: z
      .number({
        required_error: "Le projet est requis",
        invalid_type_error: "Le projet est requis",
      })
      .int("Le projet est requis")
      .positive("Le projet est requis"),
  })
  .refine((data) => !data.startDate || data.startDate <= data.deadline, {
    message: "La date limite doit être postérieure ou égale à la date de début",
    path: ["deadline"],
  });

export type CreateTaskFormData = z.infer<typeof createTaskSchema>;

export const updateTaskNameSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
});

export type UpdateTaskNameFormData = z.infer<typeof updateTaskNameSchema>;
