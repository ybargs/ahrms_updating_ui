import Image from 'next/image'
import { PawPrint } from 'lucide-react'

export function AuthShell({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div data-auth-shell className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex lg:w-[46%]">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground" aria-hidden>
            <PawPrint className="size-5" />
          </span>
          <span className="font-serif text-xl font-semibold">AHRMS</span>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-[2.5rem] bg-sidebar-accent">
          <Image
            src="/images/sanctuary.png"
            alt="Illustration of a rescued dog and cat resting together under a caretaker's hand"
            fill
            priority
            sizes="(min-width: 1024px) 40vw, 0px"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col gap-3">
          <p className="font-serif text-3xl leading-snug font-medium text-balance">
            Every record is a voice for an animal that couldn&apos;t speak for itself.
          </p>
          <p className="max-w-md text-sm leading-relaxed text-sidebar-foreground/75">
            Shared case records for police, shelters and independent reviewers. Access is limited to authorised staff and every
            action is logged.
          </p>
        </div>
      </aside>
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-12 md:px-10">
        {/* Soft organic shapes in the brand's peach and terracotta tints; decorative only. */}
        <span aria-hidden className="auth-blob pointer-events-none absolute -top-24 -right-20 size-72 bg-secondary/70" />
        <span aria-hidden className="auth-blob auth-blob-alt pointer-events-none absolute -bottom-28 -left-24 size-80 bg-accent/10" />
        <div className="relative flex w-full max-w-sm flex-col gap-8 rounded-3xl border border-border bg-card/80 p-6 shadow-sm backdrop-blur-sm sm:p-8 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
          <div className="flex items-center gap-2.5 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground" aria-hidden>
              <PawPrint className="size-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-serif text-xl font-semibold">AHRMS</span>
              <span className="text-xs text-muted-foreground">Animal Harassment Records</span>
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="leading-relaxed text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
