import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ContactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email.").max(255),
  subject: z.string().trim().min(3, "Subject is too short.").max(200),
  category: z.enum([
    "General Inquiry",
    "Technical Support",
    "Bug Report",
    "Feature Request",
    "Billing",
    "Partnership",
    "Other",
  ]),
  message: z.string().trim().min(10, "Please write at least 10 characters.").max(4000),
  page_url: z.string().max(500).optional(),
});

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => ContactSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_submissions").insert({
      name: data.name,
      email: data.email,
      subject: data.subject,
      category: data.category,
      message: data.message,
      page_url: data.page_url ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });
