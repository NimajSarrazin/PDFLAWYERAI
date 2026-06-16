import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import Link from "next/link";

export default function TermsPage() {
  return (
    <MaxWidthWrapper className="py-16 space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">CGU - Conditions générales d&apos;utilisation</h1>
      <p className="text-sm text-muted-foreground">Dernière mise à jour : 16/06/2026</p>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">1. Objet du service</h2>
        <p>
          PDF Lawyer AI propose un assistant d&apos;analyse de documents juridiques. Les réponses
          générées sont fournies à titre informatif et ne constituent pas un avis juridique.
        </p>
      </section>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">2. Compte utilisateur</h2>
        <p>
          La création de compte est nécessaire pour accéder aux fonctionnalités principales. Vous
          vous engagez à fournir des informations exactes et à préserver la confidentialité de vos
          identifiants.
        </p>
      </section>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">3. Paiement et abonnements</h2>
        <p>
          Certains services sont accessibles via abonnement ou achat. Les prix et conditions
          affichés sur la page de tarification au moment du paiement sont applicables.
        </p>
      </section>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">4. Utilisation autorisée</h2>
        <p>
          Vous vous engagez à ne pas utiliser la plateforme à des fins frauduleuses, illégales ou
          portant atteinte aux droits de tiers.
        </p>
      </section>

      <section className="space-y-3 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">5. Données et confidentialité</h2>
        <p>
          Le traitement des données personnelles et des cookies est précisé dans les pages dédiées
          de mentions légales et politique cookies.
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-5 pt-2 text-sm">
        <Link href="/legal" className="text-pink-600 hover:underline">
          Voir les mentions légales
        </Link>
        <Link href="/cookies" className="text-pink-600 hover:underline">
          Voir la politique cookies
        </Link>
        <Link href="/" className="text-pink-600 hover:underline">
          ← Retour à l&apos;accueil
        </Link>
      </div>
    </MaxWidthWrapper>
  );
}
