import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { KeyRound, Mail, User } from "lucide-react";

const kindeIssuerUrl = process.env.KINDE_ISSUER_URL ?? "";

export default async function ProfilePage() {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user) return null;

  const displayName =
    [user.given_name, user.family_name].filter(Boolean).join(" ") ||
    user.email ||
    "—";

  const changePasswordUrl = kindeIssuerUrl
    ? `${kindeIssuerUrl}/auth/forgot_password`
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:p-10">
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        Profile
      </h1>
      <p className="mt-1 text-muted-foreground">
        Your account details and security options.
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            Name, email, and password are managed by your sign-in provider.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-muted p-2.5">
              <User className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">Name</p>
              <p className="mt-0.5 truncate text-foreground">{displayName}</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-muted p-2.5">
              <Mail className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="mt-0.5 truncate text-foreground">
                {user.email ?? "—"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 border-t border-border pt-6">
            <div className="rounded-lg bg-muted p-2.5">
              <KeyRound className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">
                Password
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                To change your password, use the link below. You’ll receive a
                one-time code by email to reset it.
              </p>
              {changePasswordUrl ? (
                <Button variant="outline" size="sm" className="mt-3" asChild>
                  <a
                    href={changePasswordUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Change password
                  </a>
                </Button>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  Sign out and use “Forgot password” on the sign-in page to reset
                  your password.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
