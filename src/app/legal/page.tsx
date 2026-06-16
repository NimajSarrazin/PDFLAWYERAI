import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import Link from "next/link";

export default function LegalPage() {
  return (
    <MaxWidthWrapper className="py-16 space-y-10">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Mentions légales</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          Dernière mise à jour : 16/06/2026
        </p>
        <div className="mt-6 space-y-4 text-muted-foreground">
          <p>
            Le site PDF Lawyer AI est édité par l'équipe PDF Lawyer AI. Pour toute question
            juridique ou demande liée aux données personnelles, vous pouvez nous écrire via la
            page support.
          </p>
          <p>
            Hébergement, sécurité et infrastructure peuvent être opérés par des prestataires
            techniques conformes aux standards de sécurité du marché.
          </p>
          <p>
            Les contenus du site sont protégés par le droit de la propriété intellectuelle. Toute
            reproduction, adaptation ou diffusion sans autorisation préalable est interdite.
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold tracking-tight">CGU (Conditions générales d&apos;utilisation)</h2>
        <div className="mt-4 space-y-4 text-muted-foreground">
          <p>
            L&apos;utilisation de PDF Lawyer AI implique l&apos;acceptation des présentes CGU. Le service
            permet d&apos;analyser des documents PDF avec assistance IA et ne remplace pas un conseil
            juridique professionnel individualisé.
          </p>
          <p>
            En créant un compte, vous garantissez l&apos;exactitude des informations transmises, et vous
            êtes responsable de la confidentialité de vos identifiants.
          </p>
          <p>
            Les achats d&apos;abonnement ou de services additionnels sont soumis à validation du paiement.
            Les conditions tarifaires affichées au moment de l&apos;achat font foi.
          </p>
        </div>
        <Link href="/terms" className="mt-4 inline-block text-sm text-pink-600 hover:underline">
          Lire la page CGU détaillée
        </Link>
      </section>

      <section>
        <h2 className="text-2xl font-semibold tracking-tight">Cookies</h2>
        <div className="mt-4 space-y-4 text-muted-foreground">
          <p>
            Des cookies essentiels sont utilisés pour la connexion, la sécurité de session et la
            continuité du parcours de création de compte et d&apos;achat.
          </p>
          <p>
            Des cookies facultatifs peuvent être utilisés pour mesurer l&apos;utilisation du service et
            améliorer l&apos;expérience produit, sous réserve de votre consentement.
          </p>
          <p>
            Vous pouvez accepter ou refuser les cookies facultatifs via la bannière de consentement,
            et modifier vos préférences à tout moment en supprimant les cookies de votre navigateur.
          </p>
        </div>
        <Link href="/cookies" className="mt-4 inline-block text-sm text-pink-600 hover:underline">
          Lire la politique cookies détaillée
        </Link>
      </section>

      <Link href="/" className="inline-block text-sm text-pink-600 hover:underline">
        ← Retour à l&apos;accueil
      </Link>
    </MaxWidthWrapper>
  );
}
