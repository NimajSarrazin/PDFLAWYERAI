import { redirect } from "next/navigation"
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server"
import { db } from "@/db"

type Props = { searchParams: Promise<{ origin?: string }> }

export default async function AuthCallbackPage({ searchParams }: Props) {
    const { getUser } = await getKindeServerSession()
    const user = await getUser()

    if (!user || !user.id || !user.email) {
        redirect("/sign-in")
    }

    try {
        const dbUser = await db.user.findFirst({
            where: { id: user.id },
        })
        if (!dbUser) {
            await db.user.create({
                data: {
                    id: user.id,
                    email: user.email,
                },
            })
        }
    } catch (err) {
        console.error("[auth-callback] Database error:", err)
        // Still redirect so user isn't stuck; dashboard may retry or show error
    }

    const origin = (await searchParams).origin
    const target = origin ? `/${origin}` : "/dashboard"
    redirect(target)
}
