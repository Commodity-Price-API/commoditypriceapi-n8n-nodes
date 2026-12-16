# CommodityPriceAPI node for n8n

This is an n8n community node. It lets you use [CommodityPriceAPI](https://commoditypriceapi.com) in your n8n workflows to get live and historical prices of gold, silver, oil, metals, energy and agricultural commodities.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation and install:

```
@commoditypriceapi/n8n-nodes-commoditypriceapi
```

## Operations

**Price**

- **Get Latest Prices**: latest prices of one or more commodities, one item per commodity
- **Get Live Price**: live price, bid and ask of gold, silver, platinum, palladium, WTI and Brent crude oil, or copper, optionally with the price per gram, per tola or per gram for each gold carat
- **Get Historical Prices**: open, high, low and close on a past date
- **Get Price History**: daily open, high, low and close between two dates, up to 365 days (Standard plan and above)
- **Get Price Change**: change and change percent between two dates (Standard plan and above)
- **Get Intraday Prices**: prices of one commodity through a single UTC day at intervals from 1 minute to 1 day (Advanced plan and above)

**Symbol**

- **Get Many**: every commodity you can request, with its name, category, unit and currency

**Account**

- **Get Usage**: your plan, monthly request quota, requests used and requests remaining

**Get Latest Prices** and **Get Live Price** accept a **Currency** option (Standard plan and above) to convert prices, for example to EUR or INR. The other price operations return each commodity's own currency. Turn off **Simplify** to get the raw API response instead of one item per commodity.

If the API cannot return a commodity you asked for, it still gets an item, with empty prices and a `message` explaining why (plus `suggestions` when there are close matches). If the API answers under a different symbol, for example `PL` as `XPT`, that item also carries `requestedSymbol` and `message`.

The node can also be used as a tool by n8n's AI Agent.

## Credentials

You need a CommodityPriceAPI account and API key.

1. Sign up at [commoditypriceapi.com](https://commoditypriceapi.com) or log in.
2. Copy your API key from the [dashboard](https://commoditypriceapi.com/dashboard).
3. In n8n, create a new **CommodityPriceAPI API** credential and paste the key.

n8n checks the key when you save the credential. The key is sent in the `x-api-key` header.

## Compatibility

Requires n8n 2.46.1 or later. Tested with n8n 2.50.14.

## Usage

- **Daily price report:** Schedule Trigger (every weekday at 9:00) → CommodityPriceAPI, Get Latest Prices (Gold, Silver, Brent) → Google Sheets or Slack.
- **Price alert:** Schedule Trigger (every hour) → CommodityPriceAPI, Get Latest Prices (Gold) → If (price is above your level) → Email or Telegram.
- **Gold rate per tola:** CommodityPriceAPI, Get Live Price (Gold, also return price per tola) → your website or a WhatsApp message.

Each run uses one API request per input item. **Get Intraday Prices** uses one request per 100 prices.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [CommodityPriceAPI documentation](https://commoditypriceapi.com/docs)
- [All supported symbols](https://commoditypriceapi.com/symbols)

## Version history

- **1.0.0**: first release with price, symbol and account operations.
