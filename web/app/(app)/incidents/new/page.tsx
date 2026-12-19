import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { requireStaff } from '@/lib/session'
import { can } from '@/lib/permissions'
import { getOffenseTypes } from '@/lib/data'
import { PageHeader } from '@/components/ahrms/page'
import { IncidentForm } from '@/components/ahrms/incident-form'

export const metadata: Metadata = { title: 'Report incident' }

function manilaToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date())
}

export default async function NewIncidentPage() {
  const staff = await requireStaff('createIncident')
  const types = await getOffenseTypes()
  return (
    <>
      <Link href="/incidents" className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
        <ChevronLeft aria-hidden className="size-4" />
        Back to incidents
      </Link>
      <PageHeader
        eyebrow="New case"
        title="Report an incident"
        description="File what you know now. The case number is assigned when you submit, and police take it from there."
      />
      <div className="max-w-3xl">
        <IncidentForm types={types} today={manilaToday()} canRecordAnimals={can(staff.role, 'manageAnimals')} />
      </div>
    </>
  )
}
