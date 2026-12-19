import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CalendarDays, ChevronLeft, CircleCheck, FileText, Film, Image as ImageIcon, Lock, MapPin, UserRound } from 'lucide-react'
import { requireStaff } from '@/lib/session'
import { can, nextStatuses, OPEN_DISPUTE_STATUSES } from '@/lib/permissions'
import { getIncidentDetail, listOffenderOptions } from '@/lib/data'
import {
  ACTION_LABEL,
  MEDIA_TYPES,
  OFFENDER_ROLE_LABEL,
  ROLE_LABEL,
  STATUS_LABEL,
  describeDetails,
  formatDate,
  formatDateTime,
  offenderName,
} from '@/lib/format'
import { EmptyState, Panel } from '@/components/ahrms/page'
import { DisputeBadge, SeverityMeter, StatusBadge } from '@/components/ahrms/badges'
import { Reveal } from '@/components/ahrms/incident/reveal'
import { StatusControl, type StatusOption } from '@/components/ahrms/incident/status-control'
import { AddAnimalForm, AnimalOutcomeForm } from '@/components/ahrms/incident/animal-forms'
import { AddEvidenceForm } from '@/components/ahrms/incident/evidence-form'
import { FileDisputeForm, LinkOffenderForm, OffenderOutcomeForm } from '@/components/ahrms/incident/offender-forms'
import { DisputeReview } from '@/components/ahrms/dispute-review'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }

function parseId(raw: string) {
  return /^\d{1,9}$/.test(raw) ? Number(raw) : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  return { title: parseId(id) ? `Incident #${id}` : 'Incident' }
}

const STATUS_HINT: Record<string, string> = {
  UNDER_INVESTIGATION: 'Police are gathering findings.',
  VERIFIED: 'Findings confirm the report.',
  DISMISSED: 'Not substantiated or out of scope. A reason is required.',
  CLOSED: 'No further action. Only an administrator can reopen it.',
}

function statusOptions(current: string, targets: string[]): StatusOption[] {
  return targets.map((t) => ({
    value: t,
    label: current === 'CLOSED' ? 'Reopen investigation' : current === 'DISMISSED' && t === 'UNDER_INVESTIGATION' ? 'Resume investigation' : STATUS_LABEL[t],
    hint: current === 'CLOSED' ? 'Returns the case to active investigation. A reason is required.' : STATUS_HINT[t] ?? '',
  }))
}

function mediaIcon(type: string) {
  if (type.startsWith('image/')) return ImageIcon
  if (type.startsWith('video/')) return Film
  return FileText
}

function Fact({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
      <div className="flex min-w-0 flex-col">
        <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
        <dd className="text-sm text-foreground">{children}</dd>
      </div>
    </div>
  )
}

export default async function IncidentPage({ params, searchParams }: Props) {
  const staff = await requireStaff()
  const id = parseId((await params).id)
  if (!id) notFound()
  const { created } = await searchParams
  const detail = await getIncidentDetail(id)
  if (!detail) notFound()
  const { incident, people, animals, files, disputes, timeline } = detail

  const role = staff.role
  const targets = nextStatuses(role, incident.status)
  const mayChangeStatus = can(role, 'updateIncidentStatus')
  const mayManageAnimals = can(role, 'manageAnimals')
  const mayAddEvidence = can(role, 'addEvidence')
  const mayManageOffenders = can(role, 'manageOffenders')
  const mayFileDispute = can(role, 'fileDispute')
  const mayReview = can(role, 'reviewDispute')
  const registry = mayManageOffenders ? await listOffenderOptions() : []
  const linkedIds = new Set(people.map((p) => p.offenderId))
  const openDisputeLinks = new Set(
    disputes.filter((d) => (OPEN_DISPUTE_STATUSES as string[]).includes(d.disputeStatus)).map((d) => d.incidentOffenderId),
  )

  return (
    <>
      <Link href="/incidents" className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
        <ChevronLeft aria-hidden className="size-4" />
        All incidents
      </Link>

      {created ? (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-accent/40 bg-secondary p-4 text-sm text-secondary-foreground">
          <CircleCheck aria-hidden className="size-5 text-primary" />
          <span>
            <span className="font-semibold">Report filed as {incident.incidentNo}.</span> Police will triage it from the new reports queue.
          </span>
        </p>
      ) : null}

      <header className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-sm font-semibold tracking-wide text-accent">{incident.incidentNo}</p>
          <StatusBadge status={incident.status} />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{incident.offenseType}</h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <SeverityMeter level={incident.severity} showLabel />
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden className="size-4" />
              {formatDate(incident.incidentDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden className="size-4" />
              {incident.location}
            </span>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <Panel id="narrative" title="Narrative">
            <p className="leading-relaxed whitespace-pre-line text-foreground">{incident.description}</p>
            {incident.offenseDescription ? (
              <p className="rounded-xl bg-muted/60 p-3 text-sm leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{incident.offenseType}:</span> {incident.offenseDescription}
              </p>
            ) : null}
          </Panel>

          <Panel id="people" title="People involved" description="Persons recorded against this case from the offender registry.">
            {people.length ? (
              <ul className="flex flex-col gap-3">
                {people.map((p) => {
                  const name = offenderName(p)
                  return (
                    <li key={p.incidentOffenderId} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <p className="font-semibold text-foreground">
                            {name}
                            {p.alias ? <span className="font-normal text-muted-foreground"> “{p.alias}”</span> : null}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {OFFENDER_ROLE_LABEL[p.role] ?? p.role} · Outcome: {p.outcome ?? 'Not yet recorded'}
                          </p>
                        </div>
                        {openDisputeLinks.has(p.incidentOffenderId) ? (
                          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">Dispute open</span>
                        ) : null}
                      </div>
                      {mayManageOffenders ? <OffenderOutcomeForm linkId={p.incidentOffenderId} current={p.outcome} personName={name} /> : null}
                      {mayFileDispute && !openDisputeLinks.has(p.incidentOffenderId) ? (
                        <Reveal label="File a dispute">
                          <FileDisputeForm linkId={p.incidentOffenderId} personName={name} />
                        </Reveal>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState compact title="No one linked yet" description="People are linked once police identify them." />
            )}
            {mayManageOffenders ? (
              <Reveal label="Link a person">
                <LinkOffenderForm
                  incidentId={incident.incidentId}
                  people={registry
                    .filter((o) => !linkedIds.has(o.offenderId))
                    .map((o) => ({ offenderId: o.offenderId, label: `${offenderName(o)}${o.alias ? ` (${o.alias})` : ''}` }))}
                />
              </Reveal>
            ) : null}
          </Panel>

          <Panel id="animals" title="Animals" description="Each animal in the case and its current condition or outcome.">
            {animals.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {animals.map((a) => {
                  const label = a.name ? `${a.name} (${a.species})` : a.species
                  return (
                    <li key={a.incidentAnimalId} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
                      <div className="flex flex-col gap-0.5">
                        <p className="font-semibold text-foreground">
                          {a.name ?? 'Unnamed'} <span className="font-normal text-muted-foreground">· {a.species}</span>
                        </p>
                        <p className="text-sm text-muted-foreground">{a.conditionOutcome ?? 'Outcome not yet recorded'}</p>
                      </div>
                      {mayManageAnimals ? <AnimalOutcomeForm animalId={a.incidentAnimalId} current={a.conditionOutcome} animalLabel={label} /> : null}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState compact title="No animals recorded" description="Shelter staff add animals as they are examined." />
            )}
            {mayManageAnimals ? (
              <Reveal label="Add animal">
                <AddAnimalForm incidentId={incident.incidentId} />
              </Reveal>
            ) : null}
          </Panel>

          <Panel id="evidence" title="Evidence" description="Where each item is stored, newest first.">
            {files.length ? (
              <ul className="flex flex-col divide-y divide-border">
                {files.map((f) => {
                  const Icon = mediaIcon(f.mediaType)
                  const isWeb = /^https?:\/\//i.test(f.sourceLink)
                  return (
                    <li key={f.evidenceId} className="flex gap-3 py-3">
                      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                        <Icon className="size-4" />
                      </span>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="text-sm font-semibold text-foreground">{f.caption ?? 'Untitled item'}</p>
                        {isWeb ? (
                          <a href={f.sourceLink} target="_blank" rel="noreferrer noopener" className="truncate font-mono text-xs text-primary underline-offset-4 hover:underline">
                            {f.sourceLink}
                          </a>
                        ) : (
                          <p className="truncate font-mono text-xs text-muted-foreground">{f.sourceLink}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {MEDIA_TYPES.find((m) => m.value === f.mediaType)?.label ?? f.mediaType} · {f.uploaderName} · {formatDateTime(f.uploadedAt)}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState compact title="No evidence recorded" />
            )}
            {mayAddEvidence ? (
              <Reveal label="Add evidence">
                <AddEvidenceForm incidentId={incident.incidentId} />
              </Reveal>
            ) : null}
          </Panel>

          <Panel id="disputes" title="Disputes" description="Challenges to how a person is recorded on this case.">
            {disputes.length ? (
              <ul className="flex flex-col gap-3">
                {disputes.map((d) => {
                  const open = (OPEN_DISPUTE_STATUSES as string[]).includes(d.disputeStatus)
                  return (
                    <li key={d.disputeId} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <p className="font-semibold text-foreground">
                            {d.offenderFirst} {d.offenderLast}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Filed by {d.submitterName} · {formatDateTime(d.submittedAt)}
                          </p>
                        </div>
                        <DisputeBadge status={d.disputeStatus} />
                      </div>
                      <p className="text-sm leading-relaxed text-foreground">{d.reason}</p>
                      {d.resolution ? (
                        <p className="rounded-lg bg-muted/60 p-3 text-sm leading-relaxed">
                          <span className="font-semibold">Resolution{d.reviewerName ? ` by ${d.reviewerName}` : ''}:</span> {d.resolution}
                        </p>
                      ) : d.reviewerName ? (
                        <p className="text-xs text-muted-foreground">Being reviewed by {d.reviewerName}</p>
                      ) : null}
                      {open && mayReview ? <DisputeReview disputeId={d.disputeId} status={d.disputeStatus} /> : null}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState compact title="No disputes" description="Nobody has challenged this record." />
            )}
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {mayChangeStatus ? (
            <Panel id="status" title="Case status" description={`Currently ${STATUS_LABEL[incident.status]?.toLowerCase() ?? incident.status}.`}>
              {targets.length ? (
                <StatusControl incidentId={incident.incidentId} current={incident.status} options={statusOptions(incident.status, targets)} />
              ) : (
                <p className="flex items-start gap-2 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
                  <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
                  This case is closed. Only an administrator can reopen it.
                </p>
              )}
            </Panel>
          ) : null}

          <Panel id="facts" title="Case facts">
            <dl className="flex flex-col gap-4">
              <Fact icon={UserRound} label="Reported by">
                {incident.reporterName}
                <span className="block text-xs text-muted-foreground">
                  {[ROLE_LABEL[incident.reporterRole] ?? incident.reporterRole, incident.reporterOrg].filter(Boolean).join(' · ')}
                </span>
              </Fact>
              <Fact icon={CalendarDays} label="Filed">
                {formatDateTime(incident.createdAt)}
              </Fact>
              <Fact icon={CalendarDays} label="Last updated">
                {formatDateTime(incident.updatedAt ?? incident.createdAt)}
              </Fact>
            </dl>
          </Panel>

          <Panel id="timeline" title="Timeline" description="Recorded changes to this case, newest first.">
            {timeline.length ? (
              <ol className="relative flex flex-col gap-4 border-l border-border pl-5">
                {timeline.map((t) => {
                  const details = describeDetails(t.details)
                  return (
                    <li key={t.logId} className="relative flex flex-col gap-0.5">
                      <span aria-hidden className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full border-2 border-card bg-accent" />
                      <p className="text-sm text-foreground">
                        <span className="font-semibold">{t.actorName ?? 'System'}</span>{' '}
                        {(ACTION_LABEL[t.action] ?? t.action).toLowerCase()} {t.entityType === 'incidents' ? 'the case' : (t.entityType.replace(/_/g, ' '))}
                      </p>
                      {details ? <p className="text-xs leading-relaxed text-muted-foreground">{details}</p> : null}
                      <time dateTime={t.loggedAt} className="text-xs text-muted-foreground">
                        {formatDateTime(t.loggedAt)}
                      </time>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <EmptyState compact title="No recorded changes" />
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
