export interface Asset {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  sector: string;
  dailyChange: number; // Percentage
  lastUpdated: Date;
}

export interface Portfolio {
  id: string;
  name: string;
  assets: Asset[];
  isMain: boolean;
  color: string; // Hex color for charting
}

export interface PortfolioStats {
  totalValue: number;
  totalCost: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  dayChange: number;
  cashBalance: number;
}

export interface HistoricalDataPoint {
  date: string;
  value: number;
  benchmarkValue?: number;
}

// Data structure for multi-line chart
export interface ComparisonDataPoint {
  date: string;
  [key: string]: string | number; // Dynamic keys for portfolio names + 'SPY'
}

export interface PortfolioPerformance {
  id: string;
  name: string;
  color: string;
  totalReturn: number;
  maxDrawdown: number;
  sharpeRatio: number;
  finalValue: number;
}

export interface BacktestResult {
  data: HistoricalDataPoint[];
  totalReturn: number;
  maxDrawdown: number;
  sharpeRatio: number;
  benchmarkReturn: number;
}

export interface BacktestComparisonResult {
  chartData: ComparisonDataPoint[];
  performances: PortfolioPerformance[];
}

export interface ScenarioResult {
  title: string;
  description: string;
  impactScore: number; // -100 to 100
  recommendations: string[];
}

export enum TabView {
  DASHBOARD = 'DASHBOARD',
  PORTFOLIO = 'PORTFOLIO',
  BACKTEST = 'BACKTEST',
  AI_INSIGHTS = 'AI_INSIGHTS'
}