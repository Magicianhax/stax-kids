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

![A parent adds a $2 chore, the child picks Nvidia, the parent approves the photo, and payday shows the price and the fee](docs/chore-to-payday.png)

![Two dollars of Nvidia arrive, the savings in Nvidia and Apple, a price chart, and the child profile with a streak and badges](docs/savings.png)

Children also pick a character, set a savings goal, keep a streak going and earn badges.

Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail), Seeker Mobile Apps track.

## Try it

Install the APK from [Releases](https://github.com/Magicianhax/stax-kids/releases/latest). The first screen asks for
**Real money** or **Practice**.

- **Practice**: prices are real, no money moves, and payday asks your wallet to sign a message. It works with
  [Fake Wallet](https://github.com/solana-mobile/mobile-wallet-adapter/releases) and an empty account.
- **Real money**: paydays spend USDC on Solana mainnet. Purchases are refused in the countries where the issuer does not
  sell, such as the US, the UK, Canada and Australia ([`region.ts`](server/src/region.ts)).

## Ready for the dApp Store

The APK is signed with its own release key, and the icon, banner, screenshots and text are in [`store/`](store/listing.md).
[Privacy](https://kids.stax.best/privacy) and [terms](https://kids.stax.best/terms) are online. The release key is never in
this repository: [`with-release-signing.js`](plugins/with-release-signing.js) reads it from the environment.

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
