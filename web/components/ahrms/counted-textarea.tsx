'use client'

import { useId, useState } from 'react'
import { cn } from '@/lib/utils'
import { Textarea } from '@/components/ui/textarea'

export type CountTone = 'short' | 'ok' | 'near'

const fmt = (n: number) => n.toLocaleString('en-US')

/** The live counter text under a long text field: how many characters, and what is still needed or left. */
export function charCountStatus(length: number, { min, max }: { min?: number; max: number }): { text: string; tone: CountTone } {
  const base = `${fmt(length)} / ${fmt(max)} characters`
  if (min && length > 0 && length < min) return { text: `${base} · ${fmt(min - length)} more needed`, tone: 'short' }
  if (min && length === 0) return { text: `${base} · ${fmt(min)} more needed`, tone: 'short' }
  const left = max - length
  if (left <= Math.round(max * 0.1)) return { text: `${base} · ${fmt(left)} left`, tone: 'near' }
  return { text: base, tone: 'ok' }
}

type Props = React.ComponentProps<'textarea'> & { maxLength: number }

/**
 * A textarea with a live character counter. The count updates on every input event and is
 * announced politely to screen readers; the server still validates the same limits.
 */
export function CountedTextarea({ id, minLength, maxLength, value, onInput, className, 'aria-describedby': describedBy, ...rest }: Props) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const countId = `${fieldId}-count`
  const [typed, setTyped] = useState(String(rest.defaultValue ?? ''))
  const length = value !== undefined ? String(value).length : typed.length
  const status = charCountStatus(length, { min: minLength, max: maxLength })
  return (
    <>
      <Textarea
        {...rest}
        id={fieldId}
        value={value}
        minLength={minLength}
        maxLength={maxLength}
        onInput={(e) => {
          setTyped(e.currentTarget.value)
          onInput?.(e)
        }}
        aria-describedby={[describedBy, countId].filter(Boolean).join(' ')}
        className={className}
      />
      <p
        id={countId}
        aria-live="polite"
        className={cn(
          'text-xs tabular-nums',
          status.tone === 'ok' ? 'text-muted-foreground' : status.tone === 'near' ? 'font-medium text-destructive' : 'text-muted-foreground',
        )}
      >
        {status.text}
      </p>
    </>
  )
}
