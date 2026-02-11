"use client"

import { Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { trpc } from "@/app/_trpc/clients"
import { Loader2 } from "lucide-react"

const LOGIN_URL = "/sign-in"

function AuthCallbackContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const origin = searchParams.get("origin")

    const { data, isSuccess, isError, error } = trpc.authCallback.useQuery(undefined, {
        retry: true,
        retryDelay: 500,
    })

    useEffect(() => {
        if (isSuccess && data?.success) {
            router.push(origin ? `/${origin}` : "/dashboard")
        } else if (isError && error?.data?.code === "UNAUTHORIZED") {
            router.push(LOGIN_URL)
        }
    }, [isSuccess, isError, data?.success, error?.data?.code, origin, router])

    if (isSuccess && data?.success) {
        return (
            <div className="w-full mt-24 flex justify-center">
                <p className="text-muted-foreground">Redirecting...</p>
            </div>
        )
    }
    if (isError && error?.data?.code === "UNAUTHORIZED") {
        return (
            <div className="w-full mt-24 flex justify-center">
                <p className="text-muted-foreground">Redirecting to sign in...</p>
            </div>
        )
    }

    return (
        <div className="w-full mt-24 flex flex-col items-center justify-center gap-4">
            <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <h3 className="font-semibold">Setting up your account...</h3>
            </div>
            <p className="text-sm text-muted-foreground">
                You will be redirected automatically.
            </p>
        </div>
    )
}

export default function AuthCallbackPage() {
    return (
        <Suspense
            fallback={
                <div className="w-full mt-24 flex flex-col items-center justify-center gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </div>
            }
        >
            <AuthCallbackContent />
        </Suspense>
    )
}
