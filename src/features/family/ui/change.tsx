import { formatMoney } from '@/features/market/money'
import { Body } from '@/features/shell/ui/kit'

/** Losses are said as plainly as gains. */
export function Change({ amount, className, currency }: { amount: number; className?: string; currency: string }) {
  const text = formatMoney(Math.abs(amount), currency)
  const same = text === formatMoney(0, currency)
  return (
    <Body className={className}>
      {same ? 'Same as you earned' : `${text} ${amount > 0 ? 'more' : 'less'} than you earned`}
    </Body>
  )
}
