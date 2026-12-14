import { Input } from './Input'
import { DEMO_FAILURE_CODE, DEMO_SUCCESS_CODE } from '@/lib/demoPayment'

interface DemoPaymentCodeInputProps {
  value: string
  onChange: (digits: string) => void
  error?: string
  disabled?: boolean
}

/**
 * Fixed 4-digit demo payment code (simulated gateway — no real card details).
 * Autofill is disabled; test codes are shown directly below the field.
 */
export function DemoPaymentCodeInput({
  value,
  onChange,
  error,
  disabled,
}: DemoPaymentCodeInputProps) {
  return (
    <div className="w-full">
      <Input
        label="Demo payment code"
        name="demo-payment-code"
        inputMode="numeric"
        autoComplete="off"
        placeholder={DEMO_SUCCESS_CODE}
        maxLength={4}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 4))}
        error={error}
        disabled={disabled}
      />
      <p className="mt-1.5 text-xs leading-5 text-slate-500">
        Test payment codes: <code className="text-slate-400">{DEMO_SUCCESS_CODE}</code> – Successful
        payment · any other 4 digits (e.g.{' '}
        <code className="text-slate-400">{DEMO_FAILURE_CODE}</code>) – Failed payment.
      </p>
    </div>
  )
}
