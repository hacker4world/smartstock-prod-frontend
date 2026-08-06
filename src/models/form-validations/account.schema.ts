import { z } from "zod";
import { AccountRole } from "../Account.model";

export const createAccountSchema = z.object({
  firstname: z.string().min(1, "Le prénom est requis"),
  lastname: z.string().min(1, "Le nom est requis"),
  username: z.string().min(1, "Le nom d'utilisateur est requis"),
  password: z
    .string()
    .min(6, "Le mot de passe doit contenir au moins 6 caractères"),
});

export type CreateAccountFormData = z.infer<typeof createAccountSchema>;

export const updateVerifiedAccountSchema = z.object({
  firstname: z.string().min(1, "Le prénom est requis"),
  lastname: z.string().min(1, "Le nom est requis"),
  username: z.string().min(1, "Le nom d'utilisateur est requis"),
  roleId: z.number({ required_error: "Le rôle est requis" }).nullable(),
});

export type UpdateVerifiedAccountFormData = z.infer<
  typeof updateVerifiedAccountSchema
>;