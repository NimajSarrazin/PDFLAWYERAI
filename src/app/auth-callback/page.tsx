"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { trpc } from "../_trpc/clients"
import { Loader2 } from "lucide-react"

const Page = () => {
    const router = useRouter()
    const searchParams = useSearchParams()
    const origin = searchParams.get('origin')

    const { data, isSuccess, isError, error } = trpc.authCallback.useQuery(undefined, {
        retry: true,
        retryDelay: 500,
    })

    useEffect(() => {
        if (isSuccess && data?.success) {
            const target = origin ? `/${origin}` : '/dashboard'
            router.replace(target)
        } else if (isError && error?.data?.code === 'UNAUTHORIZED') {
            router.replace('/sign-in')
        }
    }, [isSuccess, isError, data?.success, error?.data?.code, origin, router])

    if (isSuccess && data?.success) {
        return <div>Redirecting...</div>
    }
    if (isError && error?.data?.code === 'UNAUTHORIZED') {
        return <div>Redirecting...</div>
    }

    return (
        <div className="w-full mt-24 flex justify-center">
            <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <h3 className="font-semibold">Setting up your account...</h3>
            </div>
            <p className="text-sm text-muted-foreground">
                You will be redirected automatically.
            </p>
        </div>)
}

export default Page
