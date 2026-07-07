import { z } from "zod";

/** 4–20 chars, lowercase alphanumeric + underscore, must start with a letter */
export const USERNAME_REGEX = /^[a-z][a-z0-9_]{3,19}$/;

export const usernameSchema = z
  .string()
  .min(4, "At least 4 characters")
  .max(20, "At most 20 characters")
  .regex(
    USERNAME_REGEX,
    "Lowercase letters, numbers and underscores — must start with a letter"
  );

/** Usernames we never allow (routes, brand, abuse). */
export const RESERVED_USERNAMES = new Set([
  "admin", "root", "nextalk", "support", "help", "about", "settings",
  "chat", "login", "register", "onboarding", "api", "system", "moderator",
]);

export const registerSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .max(72, "At most 72 characters"),
  displayName: z
    .string()
    .min(2, "At least 2 characters")
    .max(50, "At most 50 characters")
    .trim(),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const onboardingSchema = z.object({
  username: usernameSchema,
  displayName: z.string().min(2, "At least 2 characters").max(50).trim(),
  bio: z.string().max(160, "Keep it under 160 characters").optional(),
  image: z.string().url().optional().or(z.literal("")),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
