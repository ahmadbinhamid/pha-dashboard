import { z } from "zod";

// Mirrors backend HOSTNAME_PATTERN (domain.validation.js); keep in sync.
const HOSTNAME_PATTERN = /^(?!-)[a-zA-Z0-9-]{1,63}(?<!-)(\.(?!-)[a-zA-Z0-9-]{1,63}(?<!-))+$/;

export const addDomainSchema = z.object({
  hostname: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter a domain")
    .max(253, "Domain is too long")
    .regex(HOSTNAME_PATTERN, "Enter a valid domain (e.g. shop.example.com)"),
});

export type AddDomainFormValues = z.infer<typeof addDomainSchema>;
