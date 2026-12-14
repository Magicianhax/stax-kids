# Stax Kids, for coding agents

Read `README.md` for what the app does.

## Map

| Path                                  | What lives there                                                |
| ------------------------------------- | --------------------------------------------------------------- |
| `src/features/family/family.ts`       | Every rule about chores and money. Pure functions, fully tested |
| `src/features/family/family-store.ts` | Saves the family on the phone. The only place that changes it   |
| `src/features/payday/`                | Wallet signing, buying, and settling purchases                  |
| `src/features/backup/`                | The saved copy of a family, locked with the wallet's signature  |
| `src/features/market/`                | Prices, currencies, charts, and the client for `server/`        |
| `src/features/shell/ui/kit.tsx`       | Shared UI. Use these before making a new component              |
| `src/app/`                            | Screens, one file per route                                     |
| `server/`                             | Holds the keys. Talks to Coingecko, Jupiter and Solana          |

## Verify

`npm run verify` runs types, lint and tests for the app and the server. Run it before saying something works.

## Rules

- **Never put a key in the app, or in any `EXPO_PUBLIC_` variable.** Everything in an APK can be read. A leaked key also
  disqualifies the hackathon entry.
- **Never release a purchase because a request failed.** Only the chain, or an expired transaction, proves that nothing was
  bought. See `useSettlePurchases`.
- **Never change `MESSAGE` or the names in `openVault`.** Every saved family is locked with them.
- **Never write over a saved copy without its `version`.** That check also stops a phone with an old copy from paying a chore
  twice. See `confirm` in `sync.ts`.
- **Never add practice and real slices together.**
- **Always apply the multiplier** when turning a token amount into shares.
- Show `<Attribution />` on every screen with Coingecko data.
- Before adding a company, run `npm --prefix server run check:live`. Roblox was left out because its Coingecko price was
  stale.
- Say company, not token. Say buy, not swap. No helper text or taglines.
- Colours and fonts are declared once, in `src/global.css`. Use classes, or `useTheme()` where a value is needed.
- Dark mode is neutral: logos bring the colour, and only moves are green or red.
- In light mode a company is a block of flat colour, sized by what the child owns. `useCompanyColour()` picks the colour, and text on a
  block is always `text-block-foreground`.
- One large `Figure` per screen. Put rows in `List`, and never a card inside a card.
- Icons come from `Icon` in `src/features/shell/ui/icon.tsx`, and only from MaterialCommunityIcons.
- Streaks, badges and goals are worked out from chores in `profile.ts`. Nothing about them is stored twice.
- Messages on screen come from `getNews`, which compares the family before and after a change. Do not show one from a button.
- Reach the wallet only through `useWallet()`. It picks Seeker Connect or Mobile Wallet Adapter.

## Things that surprise people

- Jupiter pays the network fee when a wallet has no SOL, and then signs first. The family wallet's signature is not the
  transaction id in that case. `findOutcome` in `server/src/solana.ts` handles both.
- The browser preview (`npx expo start --web`) is only for looking at screens. The wallet, the camera and the phone lock
  need Android.
