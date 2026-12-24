# Sergio Procopio

Sito ufficiale di Sergio Procopio, attore, clown e performer. È fatto con Astro 7, Tailwind CSS 4 e contenuti Markdown, e pubblicato su Vercel.

## Avvio

Servono Bun e Node.js 22.12 o successivo.

```sh
bun install
bun run dev      # http://localhost:4321
bun run check
bun run build
```

Il modulo contatti richiede `NIGHTMAIL_API_KEY` in `.env.local` e su Vercel. Usa una chiave di solo invio limitata a `sergioprocopio.it`.

## Contenuti

I contenuti sono in `src/content/`; gli schemi in `src/content.config.ts`. Dopo ogni modifica esegui `bun run check`.

| Cartella      | Contenuto                                         |
| :------------ | :------------------------------------------------ |
| `spettacoli/` | Schede degli spettacoli; il nome del file è l'URL |
| `eventi/`     | Date degli spettacoli                             |
| `corso/`      | Corso di teatro                                   |
| `date-corso/` | Date del corso                                    |
| `pages/`      | Biografia e altri testi                           |

Per aggiungere uno spettacolo o un evento, copia un file esistente. `draft: true` lo nasconde, `highlight: true` porta uno spettacolo in homepage e `isPublic: false` toglie un evento dal calendario.

## Limite di invii

Il modulo accetta 5 invii ogni 10 minuti per IP, ma il conteggio vale solo per la singola istanza. Per una protezione vera aggiungi una regola nel Vercel Firewall:

```sh
vercel firewall rules add "Rate limit actions" \
  --condition '{"type":"path","op":"pre","value":"/_actions/"}' \
  --condition '{"type":"method","op":"eq","value":"POST"}' \
  --action rate_limit --rate-limit-window 60 --rate-limit-requests 10 \
  --rate-limit-keys ip --rate-limit-action deny --yes
vercel firewall publish --yes
```
