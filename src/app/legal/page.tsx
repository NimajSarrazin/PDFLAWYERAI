import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import Link from "next/link";

export default function LegalPage() {
  return (
    <MaxWidthWrapper className="py-16">
      <h1 className="text-3xl font-bold tracking-tight">Legal</h1>
      <p className="mt-4 text-muted-foreground">
        Legal information and notices for PDF Lawyer AI will appear here.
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
