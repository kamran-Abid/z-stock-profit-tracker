# z-stock-profit-tracker

Estimate stock profit, loss, and break-even prices with adjustable commissions, charges, and tax. Save scenarios locally in SQLite and revisit them in a React app.

Enter a target sell price or a percentage change to see what you would receive after deductions. For example, you can save a 10% price increase, try a 5% decrease on the same investment, and keep both estimates for comparison. You supply the prices manually. The app runs on your computer without a market data feed or brokerage account.

## GitHub Pages

[Open the live calculator](https://kamran-abid.github.io/z-stock-profit-tracker/). The hosted version stores saved scenarios in the current browser's IndexedDB. It has no connection to your desktop SQLite file and does not sync between devices. Clearing site data removes browser history for this app.

GitHub Pages serves the root of `main`. After changing the frontend, run `npm run build:pages` and commit the generated `main.js` and `main.css` with the source changes. The stylesheet includes the [Inter font](Inter-LICENSE.txt). The separate local build in `dist/` uses the Node API and stays out of Git.

## Getting started locally

Use Node.js with the built-in `node:sqlite` module and npm. The project has been tested with Node.js 22.9.0. The npm scripts enable SQLite with `--experimental-sqlite`, so you may see an experimental feature warning.

From the project directory, run

```sh
npm ci
npm start
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) and keep the terminal running. Press **Ctrl+C** to stop the server. Your saved calculations remain on disk.

**Windows shortcut** — After installing dependencies with `npm ci`, double-click [Start Calculator.cmd](Start%20Calculator.cmd). It opens the app in your browser and starts the server if needed.

## Calculator features

| Feature | How it works |
| --- | --- |
| Optional name | Give a scenario a stock symbol or a descriptive name. Unnamed entries receive a calculation number. |
| Linked investment and shares | Enter the buy price and either the amount invested or the number of shares. The app calculates the other value and remembers which field you edited last. Fractional shares are supported. |
| Linked sell price and percentage | Enter a sell price to calculate the percentage change, or enter a percentage to calculate the sell price. Use a negative percentage to model a drop. |
| Live results | See the estimated net profit or loss and percentage return as you type. |
| Profit breakdown | Review shares, buy and sell commissions, purchase and sale amounts, deductions, after-tax proceeds, and the break-even sell price per share. |
| Adjustable rates | Expand **Commission, charges and tax** to change the four rates. Enter zero for any rate that does not apply. |
| Input validation | The app checks prices, quantities, and rates before saving. The server repeats the checks before writing to SQLite. |
| Clear all | Reset the form and restore the default rates while keeping saved entries intact. |
| Responsive layout | The form and results sit side by side on wider screens and stack on smaller screens. Light and dark themes follow the device preference. |

## Saving and managing scenarios

Select **Save calculation** to store the name, inputs, rates, and time of saving. The app also remembers whether you entered an amount or a share count and whether you entered a sell price or a percentage. It recalculates the results from those inputs when you reopen a scenario.

The **Saved** tab lists the most recently saved or updated scenarios first. Each row shows the name, timestamp, buy and sell prices, percentage change, and net profit or loss.

| To do this | Use this action |
| --- | --- |
| Resume your last scenario | Launch or reload the app. It opens the most recently saved entry. Unsaved changes are lost on reload. |
| Review an older scenario | Select its row in **Saved** to load its values into the calculator. |
| Keep two versions | Open a row, change a value or name, then choose **Save calculation**. The original entry stays in the list. |
| Update an existing entry | Choose **Edit**, adjust the inputs, then select **Save changes**. Choose **Cancel** to discard the edit. |
| Remove an entry | Choose **Delete** and confirm the name and timestamp. Deletion is permanent. |

If another tab updates or deletes an entry, the server rejects changes based on the older version. Reload to see the latest list.

## How the calculation works

The default rates come from the original HTML calculator. Change them to match the assumptions you want to model.

| Setting | Default | Applied to |
| --- | ---: | --- |
| Buy commission | 0.5% | Amount invested |
| Sell commission | 0.5% | Gross sale amount |
| Other charges | 0.606292% | Sale proceeds after sell commission |
| Tax | 5% | Sale proceeds after sell commission |

**Important assumptions** — Buy commission reduces the displayed **Actual buy** amount. It does not change the share count, net profit, or break-even price. Tax and other charges both apply to sale proceeds after sell commission, even when the trade produces a loss. These are calculator assumptions and may differ from your broker's fees or tax rules.

The formulas below use decimal rates, so 0.5% is 0.005.

```text
Amount invested   = shares × buy price
Actual buy        = amount invested × (1 − buy commission rate)
Sell amount       = shares × sell price
Actual sell       = sell amount × (1 − sell commission rate)
After tax         = actual sell × (1 − other charges rate − tax rate)
Net profit        = after tax − amount invested
Return (%)        = net profit ÷ amount invested × 100
Break-even price  = buy price ÷ [(1 − sell commission rate) × (1 − other charges rate − tax rate)]
```

### Worked example

Enter **10,000** for the amount invested, **100** for the buy price, and **10%** for the price increase. Keep the default rates. The calculator derives 100 shares and a sell price of 110.

| Result | Value |
| --- | ---: |
| Gross sale amount | 11,000.00 |
| Sell commission | 55.00 |
| Proceeds after sell commission | 10,945.00 |
| Other charges and tax | 613.61 |
| After-tax proceeds | 10,331.39 |
| **Net profit** | **+331.39** |
| **Return on investment** | **+3.31%** |
| Break-even sell price per share | 106.47 |

The 10% price increase produces a 3.31% return under these assumptions. The app uses unrounded values for calculations and displays the results to two decimal places. Use the same currency for all monetary inputs.

## Technology stack

| Technology | Role |
| --- | --- |
| React 19 and React DOM | Render the form, live results, and saved calculations. React hooks manage input state and load saved entries. |
| JavaScript, JSX, and ES modules | Define the interface and share calculation and validation logic between the browser and server. |
| HTML5 and CSS | Provide the page structure, separate stylesheet, responsive layouts, and automatic dark mode. |
| Lucide React and Fontsource Inter | Supply interface icons and a locally bundled variable font. |
| Node.js and `node:http` | Serve the compiled app and the local JSON API. |
| SQLite and `node:sqlite` | Store calculation inputs and timestamps in a local database using parameterized SQL statements. |
| Fetch API | Send requests to list, create, update, and delete calculations. |
| npm and esbuild | Install locked dependencies and bundle JavaScript, CSS, and font assets. |
| Node.js test runner and strict assertions | Test calculation results, validation, and database operations across server restarts. |

## Local storage and configuration

The server listens on `127.0.0.1`. The browser needs the Node.js server for saving and retrieving data. Opening `index.html` directly or publishing the static files alone will not run the database API.

| Setting | Default |
| --- | --- |
| Windows database | `%LOCALAPPDATA%\ZStockProfit\calculations.sqlite` |
| Database when `LOCALAPPDATA` is unset | `~/ZStockProfit/calculations.sqlite` |
| `STOCK_DATA_DIR` | Optional directory override for the database |
| `PORT` | `4173` when using `npm start`. The Windows shortcut uses port 4173. |

The server creates the directory and database on first launch. To back up your history, stop the server and copy `calculations.sqlite` to a safe location. The default database lives outside the repository, and Git ignores SQLite files in the project directory.

## Development

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies from `package-lock.json`. |
| `npm run build` | Bundle and minify the frontend into `dist/`. |
| `npm start` | Build the frontend and start the local server. |
| `npm test` | Run the calculation and API tests with a temporary database. |

After editing the frontend, run `npm run build` and refresh the browser. Restart the server after changing server code or the shared calculation model.

### Project structure

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Browser entry point |
| [src/main.jsx](src/main.jsx) | React components, linked inputs, saved history, and API calls |
| [src/style.css](src/style.css) | Layout, typography, themes, and responsive styles |
| [src/model.js](src/model.js) | Default rates, validation, and profit calculations |
| [server.js](server.js) | HTTP server, API routes, and SQLite access |
| [app.test.js](app.test.js) | Calculation, persistence, editing, deletion, and stale update tests |
| [package.json](package.json) | npm scripts and dependencies |

### Local API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/calculations` | List saved entries, newest first |
| POST | `/api/calculations` | Save a new scenario |
| PUT | `/api/calculations/:id` | Replace an existing scenario |
| DELETE | `/api/calculations/:id` | Remove a scenario |

For write requests, set `Content-Type` to `application/json`. POST and PUT accept the input object defined in [src/model.js](src/model.js). PUT and DELETE require the entry's latest `saved` timestamp in the `If-Match` header. The server returns HTTP 428 for a missing timestamp and HTTP 412 if the entry has changed or no longer exists.
