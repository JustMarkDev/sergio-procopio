import {
  escapeHtml,
  isHoneypotSubmission,
  sanitizeEmailHeader,
} from "../../src/actions/contact-security.ts";

type HeaderInput =
  | ""
  | "   "
  | "plain"
  | "  Mario   Rossi  "
  | "Mario\r\nBcc: victim@example.com"
  | "Mario\tRossi"
  | "Mario\u0000Rossi"
  | "\r\n"
  | "a\r\nb\r\nc"
  | "a\u007fb"
  | "a  \u0000  b";

type HtmlInput =
  | ""
  | "plain"
  | "<script>alert(1)</script>"
  | "a & b"
  | '"quoted"'
  | "<>&\"'"
  | "Mario <mario@example.com>"
  | '</p><p onclick="x">';

type WebsiteValue = "" | "   " | "\t\n" | "x" | "https://spam.example";

let headerIn: HeaderInput = "";
let headerOut = "";
let htmlIn: HtmlInput = "";
let htmlOut = "";
let website: WebsiteValue = "";
let honeypot = false;

export const sanitize = (value: HeaderInput) => {
  headerIn = value;
  headerOut = sanitizeEmailHeader(value);
  htmlIn = "";
  htmlOut = "";
  website = "";
  honeypot = false;
};

export const escapeMarkup = (value: HtmlInput) => {
  headerIn = "";
  headerOut = "";
  htmlIn = value;
  htmlOut = escapeHtml(value);
  website = "";
  honeypot = false;
};

export const checkHoneypot = (value: WebsiteValue) => {
  headerIn = "";
  headerOut = "";
  htmlIn = "";
  htmlOut = "";
  website = value;
  honeypot = isHoneypotSubmission(value);
};

export const sanitizedHeadersMatchSpec = () =>
  (headerIn !== "" || headerOut === "") &&
  (headerIn !== "   " || headerOut === "") &&
  (headerIn !== "plain" || headerOut === "plain") &&
  (headerIn !== "  Mario   Rossi  " || headerOut === "Mario Rossi") &&
  (headerIn !== "Mario\r\nBcc: victim@example.com" ||
    headerOut === "Mario Bcc: victim@example.com") &&
  (headerIn !== "Mario\tRossi" || headerOut === "Mario Rossi") &&
  (headerIn !== "Mario\u0000Rossi" || headerOut === "Mario Rossi") &&
  (headerIn !== "\r\n" || headerOut === "") &&
  (headerIn !== "a\r\nb\r\nc" || headerOut === "a b c") &&
  (headerIn !== "a\u007fb" || headerOut === "a b") &&
  (headerIn !== "a  \u0000  b" || headerOut === "a b");

export const sanitizedHeadersAreSingleLine = () =>
  !headerOut.includes("\r") &&
  !headerOut.includes("\n") &&
  !headerOut.includes("\t") &&
  !headerOut.includes("\u0000") &&
  !headerOut.includes("\u007f") &&
  !headerOut.includes("\u0085") &&
  !headerOut.includes("\u009f") &&
  !headerOut.includes("\u2028");

export const sanitizedHeadersAreNormalized = () =>
  headerOut === headerOut.trim() &&
  !headerOut.includes("  ") &&
  !headerOut.includes("\u00a0") &&
  !headerOut.includes("\ufeff");

export const sanitizedHeadersNeverGrow = () => headerOut.length <= headerIn.length;

export const escapedMarkupMatchesSpec = () =>
  (htmlIn !== "" || htmlOut === "") &&
  (htmlIn !== "plain" || htmlOut === "plain") &&
  (htmlIn !== "<script>alert(1)</script>" || htmlOut === "&lt;script&gt;alert(1)&lt;/script&gt;") &&
  (htmlIn !== "a & b" || htmlOut === "a &amp; b") &&
  (htmlIn !== '"quoted"' || htmlOut === "&quot;quoted&quot;") &&
  (htmlIn !== "<>&\"'" || htmlOut === "&lt;&gt;&amp;&quot;&#39;") &&
  (htmlIn !== "Mario <mario@example.com>" || htmlOut === "Mario &lt;mario@example.com&gt;") &&
  (htmlIn !== '</p><p onclick="x">' || htmlOut === "&lt;/p&gt;&lt;p onclick=&quot;x&quot;&gt;");

export const escapedMarkupHasNoRawTagsOrQuotes = () =>
  !htmlOut.includes("<") &&
  !htmlOut.includes(">") &&
  !htmlOut.includes('"') &&
  !htmlOut.includes("'") &&
  !htmlOut.replace(/&(amp|lt|gt|quot|#39);/g, "").includes("&");

export const escapedMarkupNeverShrinks = () => htmlOut.length >= htmlIn.length;

export const honeypotFlagsOnlyFilledFields = () =>
  honeypot === (website === "x" || website === "https://spam.example");
