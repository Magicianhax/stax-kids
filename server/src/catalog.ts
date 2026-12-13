/**
 * Companies a child can pick. Every mint was quoted at $2 and $20 on Jupiter before it was
 * added. `npm run check:live` repeats that check, so run it before adding or keeping one.
 */
export type Company = {
  /** CoinGecko coin id. Also the id the app uses. */
  id: string
  name: string
  ticker: string
  mint: string
  about: string
}

export const TOKEN_DECIMALS = 8
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const USDC_DECIMALS = 6

export const COMPANIES: readonly Company[] = [
  {
    id: 'apple-xstock',
    name: 'Apple',
    ticker: 'AAPL',
    mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp',
    about: 'Makes the iPhone, the iPad and the Mac.',
  },
  {
    id: 'netflix-xstock',
    name: 'Netflix',
    ticker: 'NFLX',
    mint: 'XsEH7wWfJJu2ZT3UCFeVfALnVA6CP5ur7Ee11KmzVpL',
    about: 'Makes shows and films, and streams them.',
  },
  {
    id: 'mcdonald-s-xstock',
    name: "McDonald's",
    ticker: 'MCD',
    mint: 'XsqE9cRRpzxcGKDXj1BJ7Xmg4GRhZoyY1KpmGSxAWT2',
    about: 'Sells burgers and fries all over the world.',
  },
  {
    id: 'coca-cola-xstock',
    name: 'Coca-Cola',
    ticker: 'KO',
    mint: 'XsaBXg8dU5cPM6ehmVctMkVqoiRG2ZjMo1cyBJ3AykQ',
    about: 'Makes Coke, Sprite and Fanta.',
  },
  {
    id: 'pepsico-xstock',
    name: 'PepsiCo',
    ticker: 'PEP',
    mint: 'Xsv99frTRUeornyvCfvhnDesQDWuvns1M852Pez91vF',
    about: "Makes Pepsi, Lay's and Doritos.",
  },
  {
    id: 'alphabet-xstock',
    name: 'Google',
    ticker: 'GOOGL',
    mint: 'XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN',
    about: 'Runs Google Search and YouTube.',
  },
  {
    id: 'amazon-xstock',
    name: 'Amazon',
    ticker: 'AMZN',
    mint: 'Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg',
    about: 'Delivers almost anything to your door.',
  },
  {
    id: 'tesla-xstock',
    name: 'Tesla',
    ticker: 'TSLA',
    mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB',
    about: 'Builds electric cars and big batteries.',
  },
  {
    id: 'microsoft-xstock',
    name: 'Microsoft',
    ticker: 'MSFT',
    mint: 'XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX',
    about: 'Makes Windows, Xbox and Minecraft.',
  },
  {
    id: 'nvidia-xstock',
    name: 'Nvidia',
    ticker: 'NVDA',
    mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    about: 'Makes the chips inside gaming PCs and AI.',
  },
  {
    id: 'walmart-xstock',
    name: 'Walmart',
    ticker: 'WMT',
    mint: 'Xs151QeqTCiuKtinzfRATnUESM2xTU6V9Wy8Vy538ci',
    about: 'Runs giant shops that sell everything.',
  },
  {
    id: 'meta-xstock',
    name: 'Meta',
    ticker: 'META',
    mint: 'Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu',
    about: 'Runs Instagram and WhatsApp.',
  },
  {
    id: 'sp500-xstock',
    name: '500 companies',
    ticker: 'SPY',
    mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W',
    about: 'A little bit of 500 big American companies at once.',
  },
]

const byId = new Map(COMPANIES.map((company) => [company.id, company]))

export function findCompany(id: string): Company | undefined {
  return byId.get(id)
}
