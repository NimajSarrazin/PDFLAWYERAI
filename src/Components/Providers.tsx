"use client"

import { useState, PropsWithChildren } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { httpBatchLink } from "@trpc/client"
import { trpc } from "@/app/_trpc/clients"

function getBaseUrl() {
   // In the browser, use a relative URL so that tRPC
   // calls work correctly regardless of the current origin.
   if (typeof window !== "undefined") return ""

   const raw =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.VERCEL_URL ||
      "http://localhost:3000"

   // Allow both full URLs (https://example.com) and bare hosts (example.com)
   const withProtocol = raw.startsWith("http") ? raw : `https://${raw}`

   // Normalize to avoid trailing-slash issues when concatenating paths
   return withProtocol.replace(/\/$/, "")
}

const Providers = ({ children }: PropsWithChildren) => {
   const [queryClient] = useState(() => new QueryClient())
   const [trpcClient] = useState(() => trpc.createClient({
      links: [
         httpBatchLink({
            url: `${getBaseUrl()}/api/trpc`,
         }),
      ],
   }))
   return (
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
         <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </trpc.Provider>
   )
}

export default Providers
