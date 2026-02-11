import { redirect } from "next/navigation";

/**
 * Logout callback: Kinde redirects here after logout when
 * KINDE_POST_LOGOUT_REDIRECT_URL is set to this URL.
 * We then send the user to the home page.
 */
export default function LogoutCallbackPage() {
  redirect("/");
}
