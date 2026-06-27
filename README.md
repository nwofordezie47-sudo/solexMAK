# SOLEXMAK — Live Stock Market Monitor

SOLEXMAK is a real-time stock market monitoring dashboard powered by the TwelveData API. It provides a comprehensive overview of the market, including dashboard indices, customizable watchlists, deep-dive charting capabilities, and market movers.

## Features

- **Real-Time Dashboard**: Track major indices like SPX, NDX, DJI, and VIX in real-time.
- **Customizable Watchlists**: Add and track your favorite symbols, monitor price changes, volumes, and daily highs/lows.
- **Interactive Chart Explorer**: View historical price data with customizable intervals (1m, 5m, 15m, 1H, 1D, 1W) and chart types (Line or Bar).
- **Market Movers**: Keep an eye on top gainers, top losers, and the most active stocks from your watchlist.
- **Symbol Search**: Quickly search for stocks, ETFs, and indices to add to your watchlist or view their details.
- **Responsive Design**: A sleek, dark-themed UI that works on both desktop and mobile devices.

## Tech Stack

- HTML5 / CSS3 (Vanilla)
- JavaScript (ES6+)
- [Chart.js](https://www.chartjs.org/) for data visualization
- [TwelveData API](https://twelvedata.com/) for real-time market data

## Setup Instructions

To run this project locally, you will need to provide your own TwelveData API key.

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd stock-monitor
   ```

2. **Configure your API Key:**
   Create a file named `config.js` in the root directory of the project and add your TwelveData API key:
   ```javascript
   const API_KEY = 'YOUR_TWELVEDATA_API_KEY_HERE';
   ```
   *Note: `config.js` is ignored by Git to keep your API key secure.*

3. **Run the application:**
   You can open `index.html` directly in your browser, or use a local development server (like VS Code Live Server, or Python's `http.server`) to view the app:
   ```bash
   npx serve .
   # or
   python -m http.server
   ```

4. **Enjoy monitoring the markets!**

## License

MIT License
