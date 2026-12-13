import { describe, expect, it } from "vite-plus/test";
import { buildContactEmail, sendContactMessage } from "./contact-email";

const message = {
  nome: "Mario\r\nBcc: x@example.com",
  email: "mario@example.com",
  oggetto: "<b>Spettacolo</b>",
  messaggio: "Ciao & grazie",
};

describe("contact email", () => {
  it("sends from the verified domain to the mailbox and replies to the visitor", () => {
    const email = buildContactEmail(message);
    expect(email.from).toBe("sito@sergioprocopio.it");
    expect(email.to).toEqual(["info@sergioprocopio.it"]);
    expect(email.replyTo).toEqual(["mario@example.com"]);
    expect(email.subject).toBe("Nuovo contatto dal sito web da Mario Bcc: x@example.com");
    expect(email.html).toContain("&lt;b&gt;Spettacolo&lt;/b&gt;");
    expect(email.html).toContain("Ciao &amp; grazie");
    expect(email.text).toContain("Oggetto: <b>Spettacolo</b>");
  });

  it("posts to Nightmail with the bearer key and an idempotency key", async () => {
    const calls: Request[] = [];
    const fake = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push(new Request(input, init));
      return new Response(JSON.stringify({ id: "email_1", status: "queued" }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;
    const data = await sendContactMessage(message, "nm_test", "key-1", fake);
    expect(data).toMatchObject({ id: "email_1" });
    const request = calls[0];
    expect(request.url).toBe("https://nightmail.dev/v1/emails/send");
    expect(request.headers.get("Authorization")).toBe("Bearer nm_test");
    expect(request.headers.get("Idempotency-Key")).toBe("key-1");
    expect(JSON.parse(await request.text())).toMatchObject({ from: "sito@sergioprocopio.it" });
  });

  it("surfaces the Nightmail error message", async () => {
    const fake = (async () =>
      new Response(JSON.stringify({ error: { code: "X", message: "Dominio non verificato" } }), {
        status: 422,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;
    await expect(sendContactMessage(message, "nm_test", "key-2", fake)).rejects.toThrow(
      "Dominio non verificato",
    );
  });
});
