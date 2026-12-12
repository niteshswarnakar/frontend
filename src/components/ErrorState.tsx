import { AlertTriangle } from 'lucide-react'

import { Button } from '@/components/Button'
import { cn } from '@/lib/cn'

interface ErrorStateProps {
  message: string
  title?: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({
  message,
  title = 'Something went wrong',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 px-6 py-12 text-center',
        className,
      )}
    >
      <AlertTriangle className="h-6 w-6 text-rose-400" aria-hidden="true" />
      <div>
        <p className="font-medium text-rose-200">{title}</p>
        <p className="mt-1 text-sm text-rose-300/80">{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
