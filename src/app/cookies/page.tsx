import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import Link from "next/link";

export default function CookiesPage() {
  return (
    <MaxWidthWrapper className="py-16">
      <h1 className="text-3xl font-bold tracking-tight">Cookie Policy</h1>
      <p className="mt-4 text-muted-foreground">
        How we use cookies and similar technologies will be described here.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block text-sm text-pink-600 hover:underline"
      >
        ← Back to home
      </Link>
    </MaxWidthWrapper>
  );
}
