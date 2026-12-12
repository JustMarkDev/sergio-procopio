import { createClient } from "@nightmail/sdk/client";
import { sendEmail } from "@nightmail/sdk";
import { escapeHtml, sanitizeEmailHeader } from "./contact-security";

export const NIGHTMAIL_BASE_URL = "https://nightmail.dev";
export const CONTACT_FROM = "sito@sergioprocopio.it";
export const CONTACT_FROM_NAME = "Sito Web";
export const CONTACT_TO = "info@sergioprocopio.it";

export type ContactMessage = {
  nome: string;
  email: string;
  oggetto?: string;
  messaggio: string;
};

export function buildContactEmail(input: ContactMessage) {
  const safeNome = escapeHtml(input.nome);
  const safeSubjectName = sanitizeEmailHeader(input.nome) || "contatto";
  const safeEmail = escapeHtml(input.email);
  const safeOggetto = escapeHtml(input.oggetto || "Nessun oggetto");
  const safeMessaggio = escapeHtml(input.messaggio);

  return {
    from: CONTACT_FROM,
    fromName: CONTACT_FROM_NAME,
    to: [CONTACT_TO],
    replyTo: [input.email],
    subject: `Nuovo contatto dal sito web da ${safeSubjectName}`,
    html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px;">Nuovo contatto dal sito web</h2>
            <p><strong>Nome:</strong> ${safeNome}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <p><strong>Oggetto:</strong> ${safeOggetto}</p>
            <div style="margin-top: 20px; padding: 15px; background-color: #f9fafb; border-radius: 5px;">
              <p><strong>Messaggio:</strong></p>
              <p style="white-space: pre-wrap;">${safeMessaggio}</p>
            </div>
          </div>
        `,
    text: `Nuovo contatto dal sito web\n\nNome: ${input.nome}\nEmail: ${input.email}\nOggetto: ${input.oggetto || "Nessun oggetto"}\n\nMessaggio:\n${input.messaggio}`,
  };
}

export async function sendContactMessage(
  input: ContactMessage,
  apiKey: string,
  idempotencyKey: string = crypto.randomUUID(),
  fetchImpl: typeof fetch = fetch,
) {
  const client = createClient({
    baseUrl: NIGHTMAIL_BASE_URL,
    fetch: fetchImpl,
    auth: (scheme) => (scheme.scheme === "bearer" ? apiKey : undefined),
  });
  const { data, error } = await sendEmail({
    client,
    headers: { "Idempotency-Key": idempotencyKey, "User-Agent": "sergioprocopio-sito" },
    body: buildContactEmail(input),
  });
  if (error || !data) {
    const message =
      (error as { error?: { message?: string } } | undefined)?.error?.message ??
      "Invio non riuscito";
    throw new Error(message);
  }
  return data;
}
