const API_BASE = 'https://api.twelvedata.com';

const state = {
  watchlist: ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA'],
  dashboardIndices: ['SPX', 'NDX', 'DJI', 'VIX'],
  charts: {
    dashboard: null,
    explorer: null,
    modal: null
  },
  intervals: {
    dashboard: '1day',
    explorer: '1day' 
  },
  chartType: 'line',
  marketOpen: false
};

const formatPrice = (price) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(price || 0);
const formatNumber = (num) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(num || 0);
const formatPercent = (val) => `${val > 0 ? '+' : ''}${parseFloat(val || 0).toFixed(2)}%`;
const getColorClass = (val) => val > 0 ? 'up' : val < 0 ? 'down' : '';

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

Chart.defaults.color = '#8b949e';
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.borderColor = '#30363d';

function showSection(id, element) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`section-${id}`).classList.add('active');
  if (element) element.classList.add('active');
  
  if(window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

const cache = new Map();

async function fetchWithCache(url, ttl = 60000) { 
  if (cache.has(url)) {
    const { data, timestamp } = cache.get(url);
    if (Date.now() - timestamp < ttl) {
      console.log('Serving from cache:', url);
      return data;
    }
  }
  
  const res = await fetch(url);
  const data = await res.json();
  
  if (data.status !== 'error') {
    cache.set(url, { data, timestamp: Date.now() });
  }
  
  return data;
}

async function fetchQuote(symbol) {
  try {
    const url = `${API_BASE}/quote?symbol=${symbol}&apikey=${API_KEY}`;
    const data = await fetchWithCache(url, 60000); 
    if(data.status === 'error') throw new Error(data.message);
    return data;
  } catch (err) {
    console.error(`Error fetching quote for ${symbol}:`, err);
    return null;
  }
}

async function fetchTimeSeries(symbol, interval, outputsize = 30) {
  try {
    const url = `${API_BASE}/time_series?symbol=${symbol}&interval=${interval}&outputsize=${outputsize}&apikey=${API_KEY}`;
    const data = await fetchWithCache(url, 120000); 
    if(data.status === 'error') throw new Error(data.message);
    return data.values ? data.values.reverse() : [];
  } catch (err) {
    console.error(`Error fetching time series for ${symbol}:`, err);
    return [];
  }
}

async function searchSymbol(query) {
  try {
    const url = `${API_BASE}/symbol_search?symbol=${query}&apikey=${API_KEY}`;
    const data = await fetchWithCache(url, 300000); 
    return data.data || [];
  } catch (err) {
    console.error(`Search error:`, err);
    return [];
  }
}

async function renderDashboardIndices() {
  const grid = document.getElementById('indexGrid');
  grid.innerHTML = ''; 
  
  for(const sym of state.dashboardIndices) {
    const data = await fetchQuote(sym);
    if(!data) continue;
    
    const change = parseFloat(data.change);
    const pct = formatPercent(data.percent_change);
    const clz = getColorClass(change);
    
    grid.innerHTML += `
      <div class="index-card">
        <div class="index-name">${data.name || sym}</div>
        <div class="index-price">${parseFloat(data.close).toFixed(2)}</div>
        <div class="index-change ${clz}">${change > 0 ? '+' : ''}${change.toFixed(2)} (${pct})</div>
      </div>
    `;
  }
}

async function renderWatchlistTables() {
  const dashBody = document.getElementById('dashboardTableBody');
  const watchBody = document.getElementById('watchlistTableBody');
  const quickWatch = document.getElementById('quickWatchList');
  
  dashBody.innerHTML = ''; watchBody.innerHTML = ''; quickWatch.innerHTML = '';
  document.getElementById('watchlistCount').textContent = `${state.watchlist.length} symbols`;

  const promises = state.watchlist.map(sym => fetchQuote(sym));
  const results = await Promise.all(promises);
  
  const validData = results.filter(d => d && d.symbol);

  validData.forEach(d => {
    const clz = getColorClass(parseFloat(d.change));
    const rowHTML = `
      <tr>
        <td class="t-sym" onclick="openModal('${d.symbol}')">${d.symbol}</td>
        <td class="t-name">${d.name}</td>
        <td class="t-num">${formatPrice(d.close)}</td>
        <td class="t-num ${clz}">${parseFloat(d.change).toFixed(2)}</td>
        <td class="t-num ${clz}">${formatPercent(d.percent_change)}</td>
        <td class="t-num">${formatPrice(d.open)}</td>
        <td class="t-num">${formatPrice(d.high)}</td>
        <td class="t-num">${formatPrice(d.low)}</td>
        <td class="t-num">${formatNumber(d.volume)}</td>
        <td><button class="btn-icon" onclick="removeFromWatchlist('${d.symbol}')">🗑</button></td>
      </tr>
    `;
    dashBody.innerHTML += rowHTML;
    
    const watchRowHTML = `
      <tr>
        <td class="t-sym" onclick="openModal('${d.symbol}')">${d.symbol}</td>
        <td class="t-name">${d.name}</td>
        <td class="t-num">${formatPrice(d.close)}</td>
        <td class="t-num ${clz}">${parseFloat(d.change).toFixed(2)}</td>
        <td class="t-num ${clz}">${formatPercent(d.percent_change)}</td>
        <td class="t-num">${formatPrice(d.high)}</td>
        <td class="t-num">${formatPrice(d.low)}</td>
        <td class="t-num">${formatNumber(d.volume)}</td>
        <td><button class="btn-icon" onclick="removeFromWatchlist('${d.symbol}')">🗑</button></td>
      </tr>
    `;
    watchBody.innerHTML += watchRowHTML;
  });

  validData.slice(0, 5).forEach(d => {
    const clz = getColorClass(parseFloat(d.change));
    quickWatch.innerHTML += `
      <div class="mover-item">
        <div class="mover-info">
          <span class="mover-sym" onclick="openModal('${d.symbol}')">${d.symbol}</span>
          <span class="mover-price">${formatPrice(d.close)}</span>
        </div>
        <div class="mover-change ${clz}">${formatPercent(d.percent_change)}</div>
      </div>
    `;
  });
  
  renderMovers(validData);
}

function renderMovers(data) {
  const sorted = [...data].sort((a,b) => parseFloat(b.percent_change) - parseFloat(a.percent_change));
  const gainers = sorted.filter(d => parseFloat(d.percent_change) > 0).slice(0,5);
  const losers = [...sorted].reverse().filter(d => parseFloat(d.percent_change) < 0).slice(0,5);
  const active = [...data].sort((a,b) => parseInt(b.volume) - parseInt(a.volume)).slice(0,5);
  
  const buildHTML = (arr) => arr.map(d => `
    <div class="mover-item">
      <div class="mover-info">
        <span class="mover-sym" onclick="openModal('${d.symbol}')">${d.symbol}</span>
        <span class="mover-price">${formatPrice(d.close)}</span>
      </div>
      <div class="mover-change ${getColorClass(parseFloat(d.change))}">${formatPercent(d.percent_change)}</div>
    </div>
  `).join('');
  
  document.getElementById('gainersList').innerHTML = buildHTML(gainers);
  document.getElementById('losersList').innerHTML = buildHTML(losers);
  document.getElementById('activeList').innerHTML = buildHTML(active);
}

function createChart(ctxId, type = 'line') {
  const ctx = document.getElementById(ctxId).getContext('2d');
  return new Chart(ctx, {
    type: type,
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: 'rgba(22, 27, 34, 0.9)',
          titleColor: '#fff',
          bodyColor: '#c9d1d9',
          borderColor: '#30363d',
          borderWidth: 1
        }
      },
      scales: {
        x: { grid: { display: false, drawBorder: false } },
        y: { position: 'right', grid: { color: 'rgba(48, 54, 61, 0.5)', drawBorder: false } }
      },
      interaction: { mode: 'nearest', axis: 'x', intersect: false }
    }
  });
}

async function updateDashboardChart(symbol = 'AAPL') {
  document.getElementById('dashboardLoader').classList.add('active');
  const data = await fetchTimeSeries(symbol, state.intervals.dashboard);
  document.getElementById('dashboardLoader').classList.remove('active');
  if(!data.length) return;
  
  const labels = data.map(d => d.datetime.split(' ')[0]);
  const prices = data.map(d => parseFloat(d.close));
  const isUp = prices[prices.length-1] >= prices[0];
  const color = isUp ? '#2ea043' : '#da3633';
  
  document.getElementById('dashChartTitle').textContent = `${symbol} — ${state.intervals.dashboard} Price`;
  
  if(!state.charts.dashboard) state.charts.dashboard = createChart('dashboardChart');
  
  state.charts.dashboard.data.labels = labels;
  state.charts.dashboard.data.datasets = [{
    label: 'Price',
    data: prices,
    borderColor: color,
    backgroundColor: `${color}20`,
    borderWidth: 2,
    fill: true,
    tension: 0.1,
    pointRadius: 0,
    pointHoverRadius: 4
  }];
  state.charts.dashboard.update();
}

async function updateExplorerChart() {
  const symbol = document.getElementById('chartSymbolInput').value.toUpperCase();
  document.getElementById('explorerLoader').classList.add('active');
  const data = await fetchTimeSeries(symbol, state.intervals.explorer, 50);
  document.getElementById('explorerLoader').classList.remove('active');
  
  if(!data.length) {
    showToast(`No chart data for ${symbol}`, 'error');
    return;
  }
  
  const labels = data.map(d => state.intervals.explorer.includes('min') ? d.datetime.split(' ')[1] : d.datetime.split(' ')[0]);
  const closes = data.map(d => parseFloat(d.close));
  
  document.getElementById('explorerChartTitle').textContent = `${symbol} — Chart`;
  
  if (state.charts.explorer) {
    if (state.charts.explorer.config.type !== state.chartType) {
      state.charts.explorer.destroy();
      state.charts.explorer = createChart('explorerChart', state.chartType);
    }
  } else {
    state.charts.explorer = createChart('explorerChart', state.chartType);
  }
  
  if(state.chartType === 'line') {
    const isUp = closes[closes.length-1] >= closes[0];
    const color = isUp ? '#2ea043' : '#da3633';
    state.charts.explorer.data.datasets = [{
      label: 'Close', data: closes, borderColor: color, backgroundColor: `${color}20`, borderWidth: 2, fill: true, tension: 0.1, pointRadius: 0
    }];
  } else {
    
    const opens = data.map(d => parseFloat(d.open));
    const colors = closes.map((c, i) => c >= opens[i] ? '#2ea043' : '#da3633');
    state.charts.explorer.data.datasets = [{
      label: 'Close', data: closes, backgroundColor: colors, borderRadius: 2
    }];
  }
  
  state.charts.explorer.data.labels = labels;
  state.charts.explorer.update();
}

async function openModal(symbol) {
  document.getElementById('stockModal').classList.add('active');
  const d = await fetchQuote(symbol);
  if(!d) return;
  
  document.getElementById('modalTitle').textContent = d.symbol;
  document.getElementById('modalSub').textContent = d.name;
  document.getElementById('modalPrice').textContent = formatPrice(d.close);
  
  const clz = getColorClass(parseFloat(d.change));
  document.getElementById('modalChange').className = `modal-change ${clz}`;
  document.getElementById('modalChange').textContent = `${parseFloat(d.change).toFixed(2)} (${formatPercent(d.percent_change)})`;
  
  document.getElementById('modalStats').innerHTML = `
    <div class="stat-box"><div class="stat-label">Open</div><div class="stat-val">${formatPrice(d.open)}</div></div>
    <div class="stat-box"><div class="stat-label">High</div><div class="stat-val">${formatPrice(d.high)}</div></div>
    <div class="stat-box"><div class="stat-label">Low</div><div class="stat-val">${formatPrice(d.low)}</div></div>
    <div class="stat-box"><div class="stat-label">Volume</div><div class="stat-val">${formatNumber(d.volume)}</div></div>
    <div class="stat-box"><div class="stat-label">Prev Close</div><div class="stat-val">${formatPrice(d.previous_close)}</div></div>
    <div class="stat-box"><div class="stat-label">52W High</div><div class="stat-val">${formatPrice(d.fifty_two_week?.high)}</div></div>
  `;

  document.getElementById('modalLoader').classList.add('active');
  const ts = await fetchTimeSeries(symbol, '1day', 30);
  document.getElementById('modalLoader').classList.remove('active');
  if(!ts.length) return;
  
  const labels = ts.map(x => x.datetime.split(' ')[0]);
  const prices = ts.map(x => parseFloat(x.close));
  const isUp = prices[prices.length-1] >= prices[0];
  const color = isUp ? '#2ea043' : '#da3633';
  
  if(!state.charts.modal) state.charts.modal = createChart('modalChart');
  state.charts.modal.data.labels = labels;
  state.charts.modal.data.datasets = [{
    label: 'Price', data: prices, borderColor: color, borderWidth: 2, tension: 0.1, pointRadius: 0
  }];
  state.charts.modal.update();
}

function closeModal() {
  document.getElementById('stockModal').classList.remove('active');
}

function addToWatchlist() {
  const input = document.getElementById('addSymbolInput');
  const sym = input.value.trim().toUpperCase();
  if(!sym) return;
  if(state.watchlist.includes(sym)) {
    showToast(`${sym} is already in watchlist`, 'error');
    return;
  }
  state.watchlist.push(sym);
  input.value = '';
  showToast(`Added ${sym} to watchlist`);
  renderWatchlistTables();
}

function removeFromWatchlist(sym) {
  state.watchlist = state.watchlist.filter(s => s !== sym);
  showToast(`Removed ${sym}`);
  renderWatchlistTables();
}

async function handleSearch() {
  const q = document.getElementById('symbolSearchInput').value.trim();
  if(!q) return;
  
  const res = await searchSymbol(q);
  const card = document.getElementById('searchResultsCard');
  const body = document.getElementById('searchResultsBody');
  
  card.style.display = 'block';
  document.getElementById('searchResultCount').textContent = `${res.length} matches`;
  
  body.innerHTML = res.map(r => `
    <tr>
      <td class="t-sym" onclick="openModal('${r.symbol}')">${r.symbol}</td>
      <td class="t-name">${r.instrument_name}</td>
      <td>${r.instrument_type}</td>
      <td>${r.exchange}</td>
      <td>${r.currency}</td>
      <td><button class="btn-primary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="document.getElementById('addSymbolInput').value='${r.symbol}'; addToWatchlist();">Add</button></td>
    </tr>
  `).join('');
}

async function init() {
  
  setInterval(() => {
    const d = new Date();
    document.getElementById('timeDisplay').textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const hour = d.getHours();
    const isOpen = hour >= 9 && hour < 16 && d.getDay() > 0 && d.getDay() < 6;
    state.marketOpen = isOpen;
    document.getElementById('marketStatusText').textContent = isOpen ? 'Market Open' : 'Market Closed';
    document.getElementById('statusDot').className = `status-dot ${isOpen ? 'open' : 'closed'}`;
  }, 1000);

  document.getElementById('mobileMenuBtn').onclick = () => document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarToggle').onclick = () => document.getElementById('sidebar').classList.toggle('open');
  
  document.getElementById('refreshBtn').onclick = () => {
    renderDashboardIndices();
    renderWatchlistTables();
    updateDashboardChart();
    showToast('Data refreshed');
    document.getElementById('lastUpdateLabel').textContent = `Last update: ${new Date().toLocaleTimeString()}`;
  };
  
  document.getElementById('addSymbolBtn').onclick = addToWatchlist;
  document.getElementById('loadChartBtn').onclick = updateExplorerChart;
  document.getElementById('symbolSearchBtn').onclick = handleSearch;

  document.getElementById('addSymbolInput').addEventListener('keypress', e => { if(e.key==='Enter') addToWatchlist() });
  document.getElementById('chartSymbolInput').addEventListener('keypress', e => { if(e.key==='Enter') updateExplorerChart() });
  document.getElementById('symbolSearchInput').addEventListener('keypress', e => { if(e.key==='Enter') handleSearch() });

  document.getElementById('intervalPills').addEventListener('click', e => {
    if(e.target.tagName === 'BUTTON') {
      document.querySelectorAll('#intervalPills .pill').forEach(p => p.classList.remove('active'));
      e.target.classList.add('active');
      state.intervals.dashboard = e.target.dataset.interval;
      updateDashboardChart();
    }
  });

  document.getElementById('chartIntervalPills').addEventListener('click', e => {
    if(e.target.tagName === 'BUTTON') {
      document.querySelectorAll('#chartIntervalPills .pill').forEach(p => p.classList.remove('active'));
      e.target.classList.add('active');
      state.intervals.explorer = e.target.dataset.interval;
      updateExplorerChart();
    }
  });

  document.getElementById('topSearchInput').addEventListener('keypress', async e => {
    if(e.key === 'Enter') {
      const sym = e.target.value.trim().toUpperCase();
      if(sym) {
        await openModal(sym);
        e.target.value = '';
      }
    }
  });

  window.setChartType = (type) => {
    state.chartType = type;
    document.getElementById('chartTypeLine').classList.toggle('active', type === 'line');
    document.getElementById('chartTypeBar').classList.toggle('active', type === 'bar');
    updateExplorerChart();
  };

  await renderDashboardIndices();
  await renderWatchlistTables();
  await updateDashboardChart();
  await updateExplorerChart();
  
  document.getElementById('lastUpdateLabel').textContent = `Last update: ${new Date().toLocaleTimeString()}`;
}

document.addEventListener('DOMContentLoaded', init);
