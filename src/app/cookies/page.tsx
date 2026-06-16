import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import Link from "next/link";

export default function CookiesPage() {
  return (
    <MaxWidthWrapper className="py-16 space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Politique de cookies</h1>
      <p className="text-sm text-muted-foreground">Derniere mise a jour : 16/06/2026</p>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">1. Pourquoi utilisons-nous des cookies ?</h2>
        <p>
          Les cookies permettent de maintenir votre session, securiser la connexion, memoriser vos
          preferences et faciliter les etapes de creation de compte et d&apos;achat.
        </p>
      </section>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">2. Types de cookies</h2>
        <p>
          Cookies essentiels : necessaires au fonctionnement technique de la plateforme (connexion,
          session, securite, paiement).
        </p>
        <p>
          Cookies optionnels : utiles pour mesurer l&apos;usage du service et ameliorer l&apos;experience.
        </p>
      </section>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">3. Consentement</h2>
        <p>
          Lors de votre premiere visite, une fenetre de consentement vous permet d&apos;accepter ou de
          refuser les cookies optionnels. Votre choix est conserve pendant 6 mois.
        </p>
      </section>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">4. Gerer vos preferences</h2>
        <p>
          Vous pouvez modifier vos preferences a tout moment en supprimant les cookies dans votre
          navigateur. La bannière de consentement reapparaitra lors de votre prochaine visite.
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-5 pt-2 text-sm">
        <Link href="/legal" className="text-pink-600 hover:underline">
          Voir les mentions legales
        </Link>
        <Link href="/terms" className="text-pink-600 hover:underline">
          Voir les CGU
        </Link>
        <Link href="/" className="text-pink-600 hover:underline">
          ← Retour a l&apos;accueil
        </Link>
      </div>
    </MaxWidthWrapper>
  );
}
