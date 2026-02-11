"use client"

import { useState, PropsWithChildren } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { httpBatchLink } from "@trpc/client"
import { trpc } from "@/app/_trpc/clients"

function getBaseUrl() {
   if (typeof window !== "undefined") return "" // browser: use relative URL so it works after sign-in from any origin
   // Vercel sets VERCEL_URL automatically; use it when NEXT_PUBLIC_APP_URL is not set
   if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL
   if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
   return "http://localhost:3000"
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
