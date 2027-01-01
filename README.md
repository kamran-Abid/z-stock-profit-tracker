# Z Stock Profit Tracker

A local-first stock trade calculator with live profit and loss estimates, configurable trading costs, and SQLite-backed saved scenarios. The React interface is built with esbuild and served by a small Node.js REST API. No market-data service or hosted backend is required.

## Requirements

- Node.js 22.5 or newer (uses the built-in `node:sqlite` module)
- npm

## Run locally

```sh
npm install
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000). `npm start` serves the built application and API. Run `npm run build` again after changing client source. Scenario data is stored in `data/scenarios.db`; set `DB_PATH` to use another SQLite file and `PORT` to change the server port.

For development, `npm run dev` starts the API and serves the most recent build. The built-in SQLite module may emit Node's experimental-module warning depending on the installed Node release.

## Features

- Calculator for stock symbol, investment amount, buy/sell prices, share count, and price movement. The related values stay synchronized as you edit them.
- Live net profit/loss, ROI, commissions, actual buy/sell totals, after-tax proceeds, and break-even sell price.
- Editable buy/sell commission rates, other charges, and tax rate. Taxes apply only to positive pre-tax profit.
- Save a new named scenario, restore the latest saved scenario on startup, load and edit saved scenarios, update them, or save edits as a separate scenario.
- Confirmation before permanent deletion, with saved and updated timestamps.
- Responsive calculator and scenario list, plus a persisted light/dark theme.
- Inter Variable, JavaScript, and SQLite storage are bundled or run locally; the app does not depend on external services.

## Calculation model

The calculator derives purchase and sale amounts from shares multiplied by the respective per-share price. Buy commission is charged on purchase amount; sell commission is charged on sale amount. Other charges are subtracted once. Tax is applied to positive profit after commissions and other charges. ROI is net profit divided by purchase amount plus buy commission. Break-even price covers the purchase amount, buy commission, and other charges after allowing for sell commission.

## REST API

The API uses JSON and stores scenario inputs in SQLite. A scenario has `name` and `inputs`; inputs include `symbol`, `investment`, `buyPrice`, `shares`, `sellPrice`, `changePercent`, `buyCommission`, `sellCommission`, `otherCharges`, and `taxRate`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/scenarios` | List scenarios, newest update first |
| `POST` | `/api/scenarios` | Create a scenario; returns `201` |
| `GET` | `/api/scenarios/:id` | Read a scenario |
| `PUT` | `/api/scenarios/:id` | Replace a scenario name and inputs |
| `DELETE` | `/api/scenarios/:id` | Delete a scenario; returns `204` |

Example:

```sh
curl -X POST http://localhost:3000/api/scenarios \
  -H 'Content-Type: application/json' \
  -d '{"name":"NVDA plan","inputs":{"symbol":"NVDA","investment":10000,"buyPrice":125,"shares":80,"sellPrice":150,"changePercent":20,"buyCommission":0.1,"sellCommission":0.1,"otherCharges":5,"taxRate":15}}'
```

Scenario names are required and limited to 100 characters. Numeric inputs must be finite and non-negative, except `changePercent`, which accepts losses down to -100%. Commission/tax rates are capped at 100%, and sell commission must be below 100%. Invalid requests return `400`; unknown scenarios return `404`.

## Test

```sh
npm test
```

Tests cover calculation and validation behavior as well as end-to-end scenario CRUD through the HTTP API using a temporary SQLite database.
