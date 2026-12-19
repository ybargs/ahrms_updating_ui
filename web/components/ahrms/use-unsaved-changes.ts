'use client'

import { useEffect, useRef } from 'react'

/**
 * Warns before the tab is closed or reloaded while a form has unsent input.
 * Listens for the form's input and submit events and the window's beforeunload event.
 */
export function useUnsavedChangesWarning<T extends HTMLFormElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const form = ref.current
    if (!form) return
    let dirty = false
    const onInput = () => {
      dirty = true
    }
    const onSubmit = () => {
      dirty = false
    }
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return
      e.preventDefault()
      e.returnValue = ''
    }
    form.addEventListener('input', onInput)
    form.addEventListener('submit', onSubmit)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      form.removeEventListener('input', onInput)
      form.removeEventListener('submit', onSubmit)
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [])
  return ref
}
