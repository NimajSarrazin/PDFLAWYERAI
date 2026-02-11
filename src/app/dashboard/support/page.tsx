import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import { Mail, MessageCircle } from "lucide-react";

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:p-10">
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        Support
      </h1>
      <p className="mt-1 text-muted-foreground">
        Get help or get in touch with us.
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Contact</CardTitle>
          <CardDescription>
            Reach out for product help, billing, or feedback.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-muted p-2.5">
              <Mail className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="mt-0.5 text-foreground">
                <a
                  href="mailto:support@pdflawyerai.com"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  support@pdflawyerai.com
                </a>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                We typically respond within 24 hours.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 border-t border-border pt-6">
            <div className="rounded-lg bg-muted p-2.5">
              <MessageCircle className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">Help</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Check the help center for guides and FAQs, or reply to any
                confirmation email with your question.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
