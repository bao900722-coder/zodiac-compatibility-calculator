"use client";

import { useState, type FormEvent } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

/** The contact form: posts to the site's own Worker, which stores the message in D1. */
export default function ContactForm({ language }: { language: string }) {
  const t = uiStringsFor(language);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSending(true);
    setStatus("");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          path: window.location.pathname,
        }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (res.ok && out.ok) {
        setStatus(t.contactSent);
        form.reset();
      } else {
        setStatus(t.contactFailed);
      }
    } catch {
      setStatus(t.contactFailed);
    } finally {
      setSending(false);
    }
  }

  return (
    <form data-shipsite-contact className="zdc-contact-form" onSubmit={send}>
      <div className="zdc-form-row">
        <label htmlFor="contact-name">{t.contactNameLabel}</label>
        <input id="contact-name" name="name" type="text" className="ss-field" autoComplete="name" />
      </div>
      <div className="zdc-form-row">
        <label htmlFor="contact-email">{t.contactEmailLabel}</label>
        <input id="contact-email" name="email" type="email" required className="ss-field" autoComplete="email" />
      </div>
      <div className="zdc-form-row">
        <label htmlFor="contact-message">{t.contactMessageLabel}</label>
        <textarea id="contact-message" name="message" rows={6} required className="ss-field" />
      </div>
      <div>
        <button type="submit" className="ss-primary" disabled={sending} aria-busy={sending}>
          {sending ? t.contactSending : t.contactSend}
        </button>
      </div>
      <p data-shipsite-status role="status" aria-live="polite" className="zdc-contact-status">
        {status}
      </p>
    </form>
  );
}
