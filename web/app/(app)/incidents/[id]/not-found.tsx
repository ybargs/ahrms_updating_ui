import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ahrms/page'

export default function IncidentNotFound() {
  return (
    <EmptyState
      title="We couldn't find that incident"
      description="The case number may be wrong, or the link is out of date."
      action={
        <Link href="/incidents" className={buttonVariants({ size: 'lg' })}>
          Back to incidents
        </Link>
      }
    />
  )
}
