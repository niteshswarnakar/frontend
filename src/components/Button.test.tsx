import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Button } from './Button'

describe('Button', () => {
  it('renders its children', () => {
    render(<Button>Book seats</Button>)
    expect(screen.getByRole('button', { name: 'Book seats' })).toBeInTheDocument()
  })

  it('fires onClick', async () => {
    const onClick = vi.fn()
    render(
      <Button variant="secondary" onClick={onClick}>
        Continue
      </Button>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('is disabled and marked busy while loading', () => {
    render(<Button loading>Reserving</Button>)

    const button = screen.getByRole('button', { name: /Reserving/ })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})
