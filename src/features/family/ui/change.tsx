import { formatMoney } from '@/features/market/money'
import { Body } from '@/features/shell/ui/kit'

type ChangeProps = { amount: number; currency: string; onBlock?: boolean }

/** Losses are said as plainly as gains. */
export function Change({ amount, currency, onBlock }: ChangeProps) {
  const text = formatMoney(Math.abs(amount), currency)
  if (text === formatMoney(0, currency)) {
    return <Body className={onBlock ? 'text-block-foreground' : 'text-muted'}>Same as you earned</Body>
  }
  const up = amount > 0
  const colour = onBlock ? (up ? 'text-block-up' : 'text-block-down') : up ? 'text-up' : 'text-down'
  return (
    <Body className={colour}>
      {text} {up ? 'more' : 'less'} than you earned
    </Body>
  )
}
