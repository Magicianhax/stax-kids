import { useQuery } from '@tanstack/react-query'

import { useFamily } from '@/features/family/family-store'
import { storage } from '@/features/shell/data-access/storage'
import { api, type CompaniesResponse, type Company } from './api'

const NO_COMPANIES: Company[] = []

/** Companies with live prices. The last answer is kept, so the jar still opens without internet. */
export function useMarket() {
  const { currency } = useFamily()
  const key = `market:${currency}`

  const { data, error, isFetching, refetch } = useQuery({
    queryFn: async () => {
      const response = await api.companies(currency)
      storage.set(key, JSON.stringify(response))
      return response
    },
    queryKey: ['companies', currency],
    placeholderData: () => {
      const saved = storage.getString(key)
      return saved ? (JSON.parse(saved) as CompaniesResponse) : undefined
    },
    refetchInterval: 60_000,
  })

  return {
    companies: data?.companies ?? NO_COMPANIES,
    currency,
    error,
    isFetching,
    rate: data?.rate,
    refetch,
  }
}

export function useChart(id: string, days: number) {
  return useQuery({
    queryFn: () => api.chart(id, days),
    queryKey: ['chart', id, days],
    staleTime: 10 * 60_000,
  })
}
