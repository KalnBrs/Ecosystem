'use client'

import StoreProvider from '@/store/StoreProvider'
import { ThemeProvider } from 'next-themes'
import { SessionProvider } from 'next-auth/react'
import { ReactNode, useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { getQueryClient } from '@/lib/queryClient'
import { Session } from 'next-auth'


export function Providers({ children, session }: { children: ReactNode, session: Session | null }) {
  const [queryClient] = useState(() => getQueryClient())
  const userId = session?.user?.id ?? null;

  return (
    <SessionProvider session={session}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <StoreProvider key={userId ?? "anon"} userId={userId}>
            {children}
          </StoreProvider>
        </ThemeProvider>
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </SessionProvider>
  )
}
