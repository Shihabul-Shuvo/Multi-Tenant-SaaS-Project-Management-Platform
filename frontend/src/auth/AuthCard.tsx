import type { ReactNode } from 'react'
import { PANEL } from '../ui/styles'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-sm px-4 py-10 sm:py-20">
      <title>{title}</title>
      <div className={`p-5 sm:p-6 ${PANEL}`}>
        <h1 className="mb-5 text-xl font-semibold">{title}</h1>
        {children}
      </div>
    </main>
  )
}
