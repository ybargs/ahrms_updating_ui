'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  LayoutDashboard,
  FolderOpen,
  Gavel,
  UsersRound,
  Tags,
  ScrollText,
  ShieldCheck,
  Menu,
  LogOut,
  UserRound,
  PawPrint,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { NavItem } from '@/lib/nav'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  incidents: FolderOpen,
  disputes: Gavel,
  offenders: UsersRound,
  types: Tags,
  audit: ScrollText,
  users: ShieldCheck,
}

type Me = { fullName: string; roleLabel: string; organization: string | null; initials: string }

export function Brand({ inverted = true }: { inverted?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg">
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-xl',
          inverted ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-primary text-primary-foreground',
        )}
        aria-hidden
      >
        <PawPrint className="size-5" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-serif text-lg font-semibold tracking-tight">AHRMS</span>
        <span className={cn('text-[11px]', inverted ? 'text-sidebar-foreground/70' : 'text-muted-foreground')}>
          Animal harassment records
        </span>
      </span>
    </Link>
  )
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? FolderOpen
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-sidebar-ring',
                active
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                  : 'text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              )}
            >
              <Icon aria-hidden className="size-4.5" />
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function useSignOut() {
  const router = useRouter()
  return async () => {
    await authClient.signOut()
    router.push('/sign-in')
    router.refresh()
  }
}

export function Sidebar({ items, me }: { items: NavItem[]; me: Me }) {
  const signOut = useSignOut()
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 bg-sidebar px-4 py-5 text-sidebar-foreground lg:flex">
      <Brand />
      <nav aria-label="Main" className="flex-1">
        <NavLinks items={items} />
      </nav>
      <div className="flex flex-col gap-3 rounded-xl border border-sidebar-border p-3">
        <Link href="/account" className="flex items-center gap-3 rounded-lg">
          <span className="flex size-9 items-center justify-center rounded-full bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
            {me.initials}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{me.fullName}</span>
            <span className="truncate text-xs text-sidebar-foreground/70">{me.roleLabel}</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-sidebar-foreground/85 hover:bg-sidebar-accent focus-visible:outline-sidebar-ring"
        >
          <LogOut aria-hidden className="size-4" />
          Sign out
        </button>
      </div>
    </aside>
  )
}

export function TopBar({ items, me }: { items: NavItem[]; me: Me }) {
  const [open, setOpen] = useState(false)
  const signOut = useSignOut()
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
      <div className="flex items-center gap-2 lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="outline" size="icon-lg" aria-label="Open navigation" />}>
            <Menu aria-hidden />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-sidebar p-4 text-sidebar-foreground">
            <SheetHeader className="p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Brand />
            </SheetHeader>
            <nav aria-label="Main" className="mt-6">
              <NavLinks items={items} onNavigate={() => setOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>
        <span className="font-serif text-lg font-semibold">AHRMS</span>
      </div>
      <p className="hidden text-sm text-muted-foreground lg:block">
        {me.organization ? (
          <>
            Signed in for <span className="font-medium text-foreground">{me.organization}</span>
          </>
        ) : (
          'Animal Harassment Records Management System'
        )}
      </p>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1 pr-3 pl-1 text-sm hover:border-accent"
            />
          }
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {me.initials}
          </span>
          <span className="hidden font-medium sm:inline">{me.fullName}</span>
          <span className="sr-only">Open account menu</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <span className="block font-semibold text-foreground">{me.fullName}</span>
              <span className="block text-xs font-normal">{me.roleLabel}</span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href="/account" />}>
            <UserRound aria-hidden />
            Profile &amp; settings
          </DropdownMenuItem>
          <DropdownMenuItem onClick={signOut}>
            <LogOut aria-hidden />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
