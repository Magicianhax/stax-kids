# Stax Kids

Children do chores and get paid in small pieces of companies they know. A native Android app for Solana Seeker.

**[kids.stax.best](https://kids.stax.best)** | **[Watch the demo](https://youtu.be/9YdJm-dZ-l4)** (2 minutes)

Powered by [Coingecko API](https://www.coingecko.com/en/api/?utm_source=stax-kids&utm_medium=referral). Price data by [Coingecko](https://www.coingecko.com?utm_source=stax-kids&utm_medium=referral).

1. A parent adds a chore and what it pays, in their own currency.
2. The child picks a company, does the chore and takes a photo.
3. The parent approves it.
4. On payday, the parent signs once. Every approved chore becomes a real tokenized stock in the family wallet.
5. The child sees what they earned and what it is worth today, up or down.

<p align="center">
  <img src="docs/payday.gif" alt="A real $2 payday: the price check, one approval in the wallet, and Nvidia arrives" width="260">
</p>

| Savings                                                                                        | A parent adds a chore                                                                 | The child picks a company                                                               | The parent approves                                                              |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| <img src="docs/1-savings.png" alt="A child owns small pieces of Nvidia and Apple" width="200"> | <img src="docs/2-new-chore.png" alt="A $2 chore to take out the rubbish" width="200"> | <img src="docs/3-pick-company.png" alt="Thirteen companies to choose from" width="200"> | <img src="docs/4-approve.png" alt="The photo of the finished chore" width="200"> |

| Payday                                                                                            | Paid                                                                             | Prices over time                                                                         | Character, streak and badges                                       |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| <img src="docs/5-payday.png" alt="What the $2 is worth when it arrives, and the fee" width="200"> | <img src="docs/6-celebrate.png" alt="Two dollars of Nvidia arrived" width="200"> | <img src="docs/7-chart.png" alt="Nvidia over a day, with one moment picked" width="200"> | <img src="docs/8-profile.png" alt="The child profile" width="200"> |

Children also pick a character, set a savings goal, keep a streak going and earn badges.

Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail), Seeker Mobile Apps track.

## Try it

Install the APK from [Releases](https://github.com/Magicianhax/stax-kids/releases/latest). The app starts in **Practice**: prices are real, no money moves, and
payday asks your wallet to sign a message. It works with [Fake Wallet](https://github.com/solana-mobile/mobile-wallet-adapter/releases)
and an empty account.

Real paydays are turned on in Settings and spend USDC on Solana mainnet. Tokenized stocks are not available to people in
the US, the UK, Canada, Australia and some other countries.

## How Coingecko API is used

All calls are in [`server/src/coingecko.ts`](server/src/coingecko.ts).

| Endpoint                   | What it does in the app                                                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `/coins/markets`           | Values every child's savings, sizes practice paydays, and prices network fees in dollars                                                        |
| `/coins/{id}/market_chart` | The price chart on each company's page                                                                                                          |
| `/simple/price`            | Turns chores priced in rupees, naira or pesos into dollars                                                                                      |
| `/coins/markets` again     | Guards real purchases: a buy is refused if it returns over 3% less than Coingecko says it is worth, or if Coingecko's price is over an hour old |

A free Demo key is enough: prices are reused for two minutes, and charts and currency rates for an hour. The API key stays on the server. The app only knows the server's address.

### Share counts

xStocks record stock splits and dividends as a multiplier on the token, and leave balances alone. Netflix split 10 for 1,
so its multiplier is 10, and an app that ignores it shows a tenth of the real value. `getMultipliers` in
[`server/src/solana.ts`](server/src/solana.ts) reads it from the chain.

## How Solana Mobile is used

- **Seeker Connect** is used on a Seeker. It opens the phone's own wallet directly.
- **Mobile Wallet Adapter** is used on every other Android phone, with any Solana wallet app. The app checks which one
  applies without opening anything, so a parent never has to choose ([`use-wallet.ts`](src/features/wallet/use-wallet.ts)).
- **One approval for a whole payday.** Both sign one transaction per company together
  ([`use-payday.ts`](src/features/payday/use-payday.ts)).
- **Jupiter** builds and sends each USDC to xStock swap ([`jupiter.ts`](server/src/jupiter.ts)).
- **No double payments.** Each signed purchase is saved on the phone before it is sent. If the app closes or the
  connection drops, the app looks the purchase up on Solana before its chores can be paid again.
- **The wallet is the account.** A parent can save the family by signing one free message. The same wallet brings it back on
  a new phone, with no email or password ([`vault.ts`](src/features/backup/vault.ts)).
- **Seeker**: Settings shows the wallet's `.skr` name and whether it holds the Seeker Genesis Token.

## Children's privacy

The app asks for a nickname and nothing else. Photos never leave the phone, and a photo is deleted as soon as a
parent approves the chore or sends it back. The parent owns the wallet and everything in it.

Everything else stays on the phone too, unless a parent chooses to save the family. Then the phone locks it before sending,
with a key made from the wallet's signature. The server stores data it cannot read, under a name that does not reveal the
wallet. A parent can delete the saved copy in Settings.

## Run it

Needs Node 22 or later, and the Android SDK with JDK 17 for the app.

```bash
npm install
npm --prefix server install
cp server/.env.example server/.env   # add your Coingecko API key
npm --prefix server run dev          # http://localhost:8787
adb reverse tcp:8787 tcp:8787        # lets a connected phone reach the server
npm run android
```

| Command                              | What it does                                            |
| ------------------------------------ | ------------------------------------------------------- |
| `npm run verify`                     | Types, lint and tests, for the app and the server       |
| `npm --prefix server run check:live` | Checks that every company can be bought at a fair price |

## What existed before

[Stax](https://www.stax.best) is our earlier web app for buying tokenized stocks, on other chains. Stax Kids is a new app,
started on 13 December 2026 from the official `expo-kit-wallet` template. It shares Stax's name and none of its code.
