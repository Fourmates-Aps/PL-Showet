import { InputState } from "@/components/input/types";

import { z } from "zod";

export const userRegisterResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export const userRegisterResponseErrorSchema = z.object({
  status: z.number(),
  data: userRegisterResponseSchema,
});

export type UserRegisterResponse = z.infer<typeof userRegisterResponseSchema>;
export type UserRegisterResponseError = z.infer<typeof userRegisterResponseErrorSchema>;

export type UserSignUpWithEmail = {
  name: Pick<InputState, "value">;
  email: Pick<InputState, "value">;
  password: Pick<InputState, "value">;
  birth_year: Pick<InputState, "value">;
};

export type UserSignInWithEmail = Omit<UserSignUpWithEmail, "name" | "birth_year">;
export type UserIsEmailRegistered = Pick<UserSignInWithEmail, "email">;
export type UserSendPasswordRecoveryEmail = Pick<UserSignInWithEmail, "email">;
export type UserUpdatePassword = Pick<UserSignInWithEmail, "password">;

export interface UserRegister extends UserSignUpWithEmail {
  supabaseId: Pick<InputState, "value">;
}
