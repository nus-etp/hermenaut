'use client'

import { useState } from 'react'

type CopyState = 'idle' | 'copied' | 'failed'

const STATE_LABELS: Record<Exclude<CopyState, 'idle'>, string> = {
  copied: 'Copied',
  failed: 'Copy failed',
}

interface CopyButtonProps {
  text: string
  label: string
  className?: string
}

export function CopyButton({ text, label, className }: CopyButtonProps) {
  const [state, setState] = useState<CopyState>('idle')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      onBlur={() => setState('idle')}
      className={className}
    >
      <span aria-live="polite">
        {state === 'idle' ? label : STATE_LABELS[state]}
      </span>
    </button>
  )
}
