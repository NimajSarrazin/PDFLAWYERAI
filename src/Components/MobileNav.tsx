"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useState } from "react";
import { Button } from "@/Components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/Components/ui/sheet";

export interface MobileNavLabels {
  menu: string;
  pricing: string;
  dashboard: string;
  logOut: string;
  signIn: string;
  getStarted: string;
}

interface MobileNavProps {
  isAuthenticated: boolean;
  labels: MobileNavLabels;
}

export function MobileNav({ isAuthenticated, labels }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={labels.menu}>
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[300px] sm:w-[350px]">
        <SheetHeader>
          <SheetTitle className="text-left">{labels.menu}</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-4 mt-8">
          <Link
            href="/pricing"
            className="text-foreground font-medium hover:text-primary transition-colors"
            onClick={() => setOpen(false)}
          >
            {labels.pricing}
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                href="/dashboard"
                className="text-foreground font-medium hover:text-primary transition-colors"
                onClick={() => setOpen(false)}
              >
                {labels.dashboard}
              </Link>
              <a
                href="/api/auth/logout?post_logout_redirect_url=/logout-callback"
                className="text-foreground font-medium hover:text-primary transition-colors"
                onClick={() => setOpen(false)}
              >
                {labels.logOut}
              </a>
            </>
          ) : (
            <>
              <a
                href="/api/auth/login"
                className="text-foreground font-medium hover:text-primary transition-colors"
                onClick={() => setOpen(false)}
              >
                {labels.signIn}
              </a>
              <a
                href="/api/auth/register"
                className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground h-9 px-4 py-2 hover:bg-primary/90 transition-colors"
                onClick={() => setOpen(false)}
              >
                {labels.getStarted}
              </a>
            </>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
