import { Asset, HistoricalDataPoint, BacktestResult, Portfolio, BacktestComparisonResult, ComparisonDataPoint, PortfolioPerformance } from '../types';

interface TickerProfile {
  name: string;
  currentRealPrice: number;
  sector: string;
  volatility: number;
  trend: number;
}

// Realistic market data profiles
export const INITIAL_MARKET_DATA: Record<string, TickerProfile> = {
  'AAPL': { name: 'Apple Inc.', currentRealPrice: 226.50, sector: 'Technology', volatility: 0.012, trend: 0.0005 },
  'MSFT': { name: 'Microsoft Corp.', currentRealPrice: 448.00, sector: 'Technology', volatility: 0.011, trend: 0.0006 },
  'GOOGL': { name: 'Alphabet Inc.', currentRealPrice: 178.00, sector: 'Technology', volatility: 0.015, trend: 0.0004 },
  'AMZN': { name: 'Amazon.com Inc.', currentRealPrice: 195.00, sector: 'Consumer Cyclical', volatility: 0.018, trend: 0.0005 },
  'TSLA': { name: 'Tesla Inc.', currentRealPrice: 245.00, sector: 'Consumer Cyclical', volatility: 0.032, trend: 0.0002 },
  'NVDA': { name: 'NVIDIA Corp.', currentRealPrice: 128.00, sector: 'Technology', volatility: 0.028, trend: 0.0025 },
  'JPM': { name: 'JPMorgan Chase', currentRealPrice: 205.00, sector: 'Financial', volatility: 0.010, trend: 0.0003 },
  'V': { name: 'Visa Inc.', currentRealPrice: 275.00, sector: 'Financial', volatility: 0.009, trend: 0.0004 },
  'JNJ': { name: 'Johnson & Johnson', currentRealPrice: 148.00, sector: 'Healthcare', volatility: 0.007, trend: 0.0001 },
  'KO': { name: 'Coca-Cola', currentRealPrice: 68.00, sector: 'Consumer Defensive', volatility: 0.006, trend: 0.0002 },
  'SPY': { name: 'S&P 500 ETF', currentRealPrice: 560.00, sector: 'Index', volatility: 0.008, trend: 0.0004 }
};

const historyCache: Record<string, HistoricalDataPoint[]> = {};

export const getOrGenerateHistory = (symbol: string, days: number = 365): HistoricalDataPoint[] => {
  if (historyCache[symbol]) return historyCache[symbol];

  const profile = INITIAL_MARKET_DATA[symbol] || { 
    name: symbol, currentRealPrice: 100, sector: 'N/A', volatility: 0.02, trend: 0 
  };

  const data: HistoricalDataPoint[] = [];
  let currentPrice = profile.currentRealPrice;
  const now = new Date();
  
  for (let i = 0; i <= days; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    data.push({
      date: date.toISOString().split('T')[0],
      value: Number(currentPrice.toFixed(2))
    });

    // Generate random movement for previous day
    const randomShock = (Math.random() - 0.5) * 2; 
    const change = profile.trend + (profile.volatility * randomShock);
    
    // Reverse calc: Previous = Current / (1 + change)
    currentPrice = currentPrice / (1 + change);
    
    if (currentPrice < 0.01) currentPrice = 0.01;
  }

  const sortedData = data.reverse();
  historyCache[symbol] = sortedData;
  return sortedData;
};

export const getLivePriceUpdate = (currentPrice: number, symbol: string): number => {
  const profile = INITIAL_MARKET_DATA[symbol] || { volatility: 0.02 };
  // Small random walk for live simulation
  const change = currentPrice * (profile.volatility * 0.05) * (Math.random() - 0.5);
  return Number((currentPrice + change).toFixed(2));
};

// Robust calculation of financial metrics
const calculateMetrics = (history: number[], days: number) => {
  if (!history || history.length < 2) {
    return { totalReturn: 0, maxDrawdown: 0, sharpeRatio: 0, finalValue: history[0] || 0 };
  }

  const startValue = history[0];
  const endValue = history[history.length - 1];
  const totalReturn = startValue !== 0 ? ((endValue - startValue) / startValue) * 100 : 0;

  // Max Drawdown
  let maxDrawdown = 0;
  let peak = history[0];
  history.forEach(value => {
    if (value > peak) peak = value;
    const drawdown = peak !== 0 ? (peak - value) / peak : 0;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  });

  // Sharpe Ratio
  const returns = history.map((v, i, arr) => i === 0 ? 0 : (v - arr[i-1])/arr[i-1]).slice(1);
  
  let sharpeRatio = 0;
  if (returns.length > 0) {
    const riskFreeRate = 0.04;
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    const annualizedVol = stdDev * Math.sqrt(252);
    
    if (annualizedVol > 0) {
      sharpeRatio = (totalReturn / 100 - riskFreeRate) / annualizedVol;
    }
  }

  return { totalReturn, maxDrawdown: maxDrawdown * 100, sharpeRatio, finalValue: endValue };
};

export const comparePortfolios = (portfolios: Portfolio[], days: number = 365): BacktestComparisonResult => {
  const benchmarkHistory = getOrGenerateHistory('SPY', days);
  const benchmarkStart = benchmarkHistory[0]?.value || 1;

  const portfolioHistories: Record<string, number[]> = {};

  // Generate composite history for each portfolio
  portfolios.forEach(p => {
    // Initialize array with 0s
    const historySeries = new Array(days + 1).fill(0);
    
    if (p.assets.length === 0) {
      portfolioHistories[p.id] = historySeries; // Empty portfolio stays 0
      return;
    }

    p.assets.forEach(asset => {
      const assetHistory = getOrGenerateHistory(asset.symbol, days);
      const len = assetHistory.length;
      // Align history by date (assuming no missing days for simplicity in simulation)
      const offset = Math.max(0, len - (days + 1));
      
      assetHistory.slice(offset).forEach((point, index) => {
        if (index < historySeries.length) {
          historySeries[index] += point.value * asset.quantity;
        }
      });
    });
    
    portfolioHistories[p.id] = historySeries;
  });

  // Generate Chart Data
  const chartData: ComparisonDataPoint[] = benchmarkHistory.map((bp, i) => {
    const dataPoint: ComparisonDataPoint = { date: bp.date };
    
    // Benchmark Return %
    dataPoint['SPY'] = ((bp.value - benchmarkStart) / benchmarkStart) * 100;

    portfolios.forEach(p => {
      const series = portfolioHistories[p.id];
      const startVal = series[0] || 1;
      const curVal = series[i] || startVal;
      // Handle case where startVal is 0 (empty portfolio)
      const pctReturn = startVal > 0 ? ((curVal - startVal) / startVal) * 100 : 0;
      dataPoint[p.id] = pctReturn;
    });

    return dataPoint;
  });

  // Calculate Metrics
  const performances: PortfolioPerformance[] = portfolios.map(p => {
    const series = portfolioHistories[p.id];
    const metrics = calculateMetrics(series, days);
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      ...metrics
    };
  });

  // Add Benchmark
  const spyMetrics = calculateMetrics(benchmarkHistory.map(h => h.value), days);
  performances.push({
    id: 'SPY',
    name: 'S&P 500 (Benchmark)',
    color: '#64748b',
    ...spyMetrics
  });

  return { chartData, performances };
};

export const runBacktest = (assets: Asset[], days: number = 365): BacktestResult => {
  const p: Portfolio = { id: 'temp', name: 'Temp', assets, isMain: true, color: '#000' };
  const res = comparePortfolios([p], days);
  const perf = res.performances.find(x => x.id === 'temp')!;
  const spy = res.performances.find(x => x.id === 'SPY')!;
  
  return {
    data: res.chartData.map(d => ({ 
      date: d.date, 
      value: Number(d['temp']), 
      benchmarkValue: Number(d['SPY'])
    })),
    totalReturn: perf.totalReturn,
    maxDrawdown: perf.maxDrawdown,
    sharpeRatio: perf.sharpeRatio,
    benchmarkReturn: spy.totalReturn
  };
};