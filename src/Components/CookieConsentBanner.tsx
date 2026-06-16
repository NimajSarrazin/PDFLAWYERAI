"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const CONSENT_KEY = "cookie-consent";
const CONSENT_COOKIE_NAME = "cookie_consent";
const CONSENT_MAX_AGE = 60 * 60 * 24 * 180; // 6 months

type ConsentValue = "accepted" | "rejected";

function readConsent(): ConsentValue | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(CONSENT_KEY);
  if (stored === "accepted" || stored === "rejected") return stored;
  return null;
}

function saveConsent(value: ConsentValue) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CONSENT_KEY, value);
  document.cookie = `${CONSENT_COOKIE_NAME}=${value};path=/;max-age=${CONSENT_MAX_AGE};SameSite=Lax`;
}

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  const language = useMemo(() => {
    if (typeof document === "undefined") return "en";
    return document.documentElement.lang?.toLowerCase().startsWith("fr") ? "fr" : "en";
  }, []);

  useEffect(() => {
    const consent = readConsent();
    setVisible(!consent);
  }, []);

  const content =
    language === "fr"
      ? {
          title: "Gestion des cookies",
          text: "Nous utilisons des cookies essentiels pour le compte utilisateur et l'achat d'abonnement, et des cookies optionnels pour améliorer le service.",
          accept: "Accepter",
          reject: "Refuser",
          learnMore: "Voir les mentions légales, CGU et politique cookies",
        }
      : {
          title: "Cookie preferences",
          text: "We use essential cookies for account creation and subscription checkout, plus optional cookies to improve the service.",
          accept: "Accept",
          reject: "Decline",
          learnMore: "View legal notice, terms and cookie policy",
        };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/75">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between md:gap-6">
        <div>
          <p className="text-sm font-semibold">{content.title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{content.text}</p>
          <Link href="/legal" className="mt-2 inline-block text-xs text-pink-600 hover:underline">
            {content.learnMore}
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              saveConsent("rejected");
              setVisible(false);
            }}
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
          >
            {content.reject}
          </button>
          <button
            type="button"
            onClick={() => {
              saveConsent("accepted");
              setVisible(false);
            }}
            className="rounded-md bg-pink-600 px-4 py-2 text-sm font-medium text-white hover:bg-pink-700"
          >
            {content.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
