import { ActionError, defineAction } from "astro:actions";
import { sendContactMessage } from "./contact-email";
import { contactFormSchema } from "./contact-schema";
import { isHoneypotSubmission, isRateLimited } from "./contact-security";

export const server = {
  sendContactEmail: defineAction({
    accept: "form",
    input: contactFormSchema,
    handler: async (input, context) => {
      // Return a normal success response so bots cannot learn that the trap fired.
      if (isHoneypotSubmission(input.website)) {
        return { success: true, data: null };
      }

      if (isRateLimited(context.clientAddress)) {
        throw new ActionError({
          code: "TOO_MANY_REQUESTS",
          message: "Troppi invii ravvicinati. Riprova tra qualche minuto.",
        });
      }

      const apiKey =
        import.meta.env.NIGHTMAIL_API_KEY || (globalThis as any).process?.env?.NIGHTMAIL_API_KEY;

      if (!apiKey) {
        console.error("Errore: NIGHTMAIL_API_KEY non trovata nell'ambiente.");
        throw new Error("Configurazione server incompleta (API Key mancante).");
      }

      try {
        const data = await sendContactMessage(input, apiKey);
        return { success: true, data };
      } catch (error) {
        console.error("Nightmail Error:", error);
        throw error;
      }
    },
  }),
};
