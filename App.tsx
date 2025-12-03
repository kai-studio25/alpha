import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  PieChart, 
  BrainCircuit, 
  Plus, 
  Search, 
  Upload,
  RefreshCw,
  Wallet,
  History,
  TrendingUp,
  AlertTriangle,
  Layers,
  Check,
  Trash2
} from 'lucide-react';
import { AreaChart, Area, LineChart as ReLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

// Components
import { AssetRow } from './components/AssetRow';
import { Modal } from './components/Modal';

// Services & Types
import { Asset, TabView, PortfolioStats, Portfolio } from './types';
import { getOrGenerateHistory, getLivePriceUpdate, comparePortfolios, INITIAL_MARKET_DATA } from './services/marketData';
import { parseHoldingsImage, generateMarketScenario } from './services/geminiService';

export default function App() {
  // --- State ---
  const [activeTab, setActiveTab] = useState<TabView>(TabView.DASHBOARD);
  
  // Multi-Portfolio State
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [activePortfolioId, setActivePortfolioId] = useState<string>('');

  // Derived Active Portfolio with safe fallback
  const activePortfolio = useMemo(() => 
    portfolios.find(p => p.id === activePortfolioId) || portfolios[0] || null
  , [portfolios, activePortfolioId]);

  const assets = activePortfolio?.assets || [];
  
  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'ADD_ASSET' | 'EDIT_ASSET' | 'CREATE_SCENARIO'>('ADD_ASSET');
  
  // Asset Form State
  const [addMethod, setAddMethod] = useState<'MANUAL' | 'IMAGE'>('MANUAL');
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [formSymbol, setFormSymbol] = useState('');
  const [formQty, setFormQty] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [uploading, setUploading] = useState(false);

  // Scenario Form State
  const [scenarioName, setScenarioName] = useState('');
  const [copyMain, setCopyMain] = useState(true);

  // AI Scenario State
  const [scenarioPrompt, setScenarioPrompt] = useState('');
  const [scenarioResult, setScenarioResult] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  // --- Initial Data Load & Simulation ---
  useEffect(() => {
    // Initial Load with "Real" historical closing prices
    const initTickers = [
      { s: 'NVDA', q: 50, avg: 95.00 },
      { s: 'TSLA', q: 100, avg: 215.00 },
      { s: 'AAPL', q: 75, avg: 185.00 }
    ];

    const initialAssets: Asset[] = initTickers.map((t, idx) => {
      const history = getOrGenerateHistory(t.s);
      const lastClose = history.length > 0 ? history[history.length - 1].value : 100;
      const profile = INITIAL_MARKET_DATA[t.s];

      return {
        id: `init-${idx}`,
        symbol: t.s,
        name: profile?.name || t.s,
        quantity: t.q,
        avgPrice: t.avg,
        currentPrice: lastClose,
        sector: profile?.sector || 'Technology',
        dailyChange: (Math.random() * 1.5) - 0.5,
        lastUpdated: new Date()
      };
    });

    const mainPortfolio: Portfolio = {
      id: 'main-portfolio',
      name: 'Main Portfolio',
      assets: initialAssets,
      isMain: true,
      color: '#10b981' // Emerald
    };

    setPortfolios([mainPortfolio]);
    setActivePortfolioId('main-portfolio');
  }, []); // Run once on mount

  // Live Price Ticker Simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setPortfolios(prevPortfolios => prevPortfolios.map(portfolio => {
        if (!portfolio.assets || portfolio.assets.length === 0) return portfolio;

        const updatedAssets = portfolio.assets.map(asset => {
          const newPrice = getLivePriceUpdate(asset.currentPrice, asset.symbol);
          const history = getOrGenerateHistory(asset.symbol);
          // Safety check for history access
          const prevClose = history.length > 1 ? history[history.length - 2].value : asset.avgPrice;
          const changePercent = prevClose !== 0 ? ((newPrice - prevClose) / prevClose) * 100 : 0;
          
          return {
            ...asset,
            currentPrice: newPrice,
            dailyChange: changePercent,
            lastUpdated: new Date()
          };
        });
        return { ...portfolio, assets: updatedAssets };
      }));
    }, 3000); 

    return () => clearInterval(interval);
  }, []);

  // --- Derived Statistics ---
  const portfolioStats: PortfolioStats = useMemo(() => {
    const totalValue = assets.reduce((sum, a) => sum + (a.currentPrice * a.quantity), 0);
    const totalCost = assets.reduce((sum, a) => sum + (a.avgPrice * a.quantity), 0);
    const totalGainLoss = totalValue - totalCost;
    const totalGainLossPercent = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;
    
    return {
      totalValue,
      totalCost,
      totalGainLoss,
      totalGainLossPercent,
      dayChange: assets.reduce((sum, a) => sum + (a.currentPrice * a.quantity * (a.dailyChange/100)), 0),
      cashBalance: 124500.00 
    };
  }, [assets]);

  // Comparative Backtest Data
  const comparisonData = useMemo(() => {
    if (portfolios.length === 0) return null;
    return comparePortfolios(portfolios, 365);
  }, [portfolios]);

  // --- Handlers ---
  const openAddAssetModal = () => {
    setModalMode('ADD_ASSET');
    setFormSymbol('');
    setFormQty('');
    setFormPrice('');
    setAddMethod('MANUAL');
    setIsModalOpen(true);
  };

  const openEditAssetModal = (asset: Asset) => {
    setModalMode('EDIT_ASSET');
    setEditingAssetId(asset.id);
    setFormSymbol(asset.symbol);
    setFormQty(asset.quantity.toString());
    setFormPrice(asset.avgPrice.toString());
    setAddMethod('MANUAL'); 
    setIsModalOpen(true);
  };

  const openCreateScenarioModal = () => {
    setModalMode('CREATE_SCENARIO');
    setScenarioName('');
    setCopyMain(true);
    setIsModalOpen(true);
  };

  const handleDeleteAsset = (id: string) => {
    if (window.confirm('이 자산을 삭제하시겠습니까?')) {
      setPortfolios(prev => prev.map(p => 
        p.id === activePortfolioId 
          ? { ...p, assets: p.assets.filter(a => a.id !== id) }
          : p
      ));
    }
  };

  const handleDeletePortfolio = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('이 시나리오 포트폴리오를 영구 삭제하시겠습니까?')) {
      setPortfolios(prev => {
        const remaining = prev.filter(p => p.id !== id);
        // If we deleted the active one, switch to the first available or main
        if (activePortfolioId === id && remaining.length > 0) {
          setTimeout(() => setActivePortfolioId(remaining[0].id), 0);
        }
        return remaining;
      });
    }
  };

  const handleAssetFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const symbol = formSymbol.toUpperCase();
    const marketInfo = INITIAL_MARKET_DATA[symbol] || { 
      name: symbol, 
      currentRealPrice: Number(formPrice) || 100, 
      sector: 'Other'
    };
    
    const history = getOrGenerateHistory(symbol);
    const lastPrice = history.length > 0 ? history[history.length - 1].value : Number(formPrice);

    if (modalMode === 'ADD_ASSET') {
      const newAsset: Asset = {
        id: Date.now().toString(),
        symbol,
        name: marketInfo.name,
        quantity: Number(formQty),
        avgPrice: Number(formPrice),
        currentPrice: lastPrice,
        sector: marketInfo.sector,
        dailyChange: 0,
        lastUpdated: new Date()
      };
      
      setPortfolios(prev => prev.map(p => 
        p.id === activePortfolioId ? { ...p, assets: [...p.assets, newAsset] } : p
      ));

    } else if (modalMode === 'EDIT_ASSET') {
      setPortfolios(prev => prev.map(p => 
        p.id === activePortfolioId ? {
          ...p,
          assets: p.assets.map(a => a.id === editingAssetId ? {
            ...a,
            quantity: Number(formQty),
            avgPrice: Number(formPrice)
          } : a)
        } : p
      ));
    }
    
    setIsModalOpen(false);
  };

  const handleScenarioSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mainAssets = portfolios.find(p => p.isMain)?.assets || [];
    
    // Create deep copy of assets with new IDs
    const newAssets = copyMain ? mainAssets.map(a => ({
      ...a, 
      id: Date.now() + Math.random().toString()
    })) : [];
    
    const colors = ['#8b5cf6', '#f97316', '#06b6d4', '#ec4899', '#eab308']; // Purple, Orange, Cyan, Pink, Yellow
    const randomColor = colors[portfolios.length % colors.length];

    const newPortfolio: Portfolio = {
      id: `scenario-${Date.now()}`,
      name: scenarioName,
      assets: newAssets,
      isMain: false,
      color: randomColor
    };

    setPortfolios([...portfolios, newPortfolio]);
    setActivePortfolioId(newPortfolio.id);
    setIsModalOpen(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploading(true);
      const file = e.target.files[0];
      const reader = new FileReader();
      
      reader.onloadend = async () => {
        const resultStr = reader.result as string;
        const base64Data = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
        
        try {
          const parsedAssets = await parseHoldingsImage(base64Data);
          if (parsedAssets.length === 0) return;

          const newAssets = parsedAssets.map(p => {
            const sym = p.symbol || 'UNKNOWN';
            const history = getOrGenerateHistory(sym);
            const price = history.length > 0 ? history[history.length-1].value : (p.avgPrice || 100);
            return {
              id: Date.now().toString() + Math.random(),
              symbol: sym,
              name: p.name || 'Imported Asset',
              quantity: p.quantity || 0,
              avgPrice: p.avgPrice || 0,
              currentPrice: price,
              sector: 'Imported',
              dailyChange: 0,
              lastUpdated: new Date()
            };
          });
          
          setPortfolios(prev => prev.map(p => 
            p.id === activePortfolioId ? { ...p, assets: [...p.assets, ...newAssets] } : p
          ));
          setIsModalOpen(false);
        } catch (err) {
          console.error(err);
          alert('Failed to analyze image.');
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const runScenarioAnalysis = async () => {
    if (!scenarioPrompt) return;
    setAnalyzing(true);
    try {
      const result = await generateMarketScenario(assets, scenarioPrompt);
      setScenarioResult(result);
    } finally {
      setAnalyzing(false);
    }
  };

  // --- Render Sections ---

  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
          <div className="text-slate-400 text-sm mb-1">총 운용자산 (AUM)</div>
          <div className="text-3xl font-mono font-bold text-white">
            ${portfolioStats.totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="text-xs text-slate-500 mt-2 flex items-center gap-1">
             <Wallet size={12} /> Balance: ${portfolioStats.cashBalance.toLocaleString()}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
          <div className="text-slate-400 text-sm mb-1">총 손익 (P&L)</div>
          <div className={`text-3xl font-mono font-bold ${portfolioStats.totalGainLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {portfolioStats.totalGainLoss >= 0 ? '+' : ''}{portfolioStats.totalGainLossPercent.toFixed(2)}%
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
          <div className="text-slate-400 text-sm mb-1">일일 변동 (Real-time)</div>
          <div className={`text-3xl font-mono font-bold ${portfolioStats.dayChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {portfolioStats.dayChange >= 0 ? '+' : ''}${Math.abs(portfolioStats.dayChange).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div onClick={() => setActiveTab(TabView.BACKTEST)} className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-col justify-center items-center cursor-pointer hover:bg-slate-800 transition-colors group">
          <Layers className="text-blue-400 mb-2 group-hover:scale-110 transition-transform" size={32} />
          <div className="text-blue-200 font-medium text-sm">Compare Scenarios</div>
        </div>
      </div>

      {/* Main Chart for Active Portfolio */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl h-[450px]">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <span className="w-2 h-6 rounded-sm bg-blue-500"></span>
              {activePortfolio?.name || 'Loading...'} Performance
            </h2>
            <p className="text-xs text-slate-500">Historical simulation based on current holdings</p>
          </div>
        </div>
        {activePortfolio && activePortfolio.assets.length > 0 && comparisonData ? (
          <ResponsiveContainer width="100%" height="85%">
            <AreaChart data={comparisonData.chartData}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={activePortfolio.color} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={activePortfolio.color} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="date" hide />
              <YAxis 
                domain={['auto', 'auto']} 
                orientation="right" 
                tick={{fill: '#64748b', fontSize: 12}}
                tickFormatter={(val) => `${val.toFixed(0)}%`}
                label={{ value: 'Return %', angle: -90, position: 'insideRight', fill: '#475569' }}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                formatter={(value: number) => [`${value.toFixed(2)}%`, 'Return']}
              />
              <Area 
                type="monotone" 
                dataKey={activePortfolio.id}
                stroke={activePortfolio.color} 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorValue)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-slate-500">
            {activePortfolio?.assets.length === 0 ? "No Assets in Portfolio" : "Initializing Chart..."}
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Current Holdings</h2>
          <button onClick={() => setActiveTab(TabView.PORTFOLIO)} className="text-sm text-blue-400 hover:text-blue-300">Manage &rarr;</button>
        </div>
        <table className="w-full text-left text-sm text-slate-400">
          <thead className="bg-slate-950 text-xs uppercase font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Asset</th>
              <th className="px-3 text-right">Qty</th>
              <th className="px-3 text-right">Last Price</th>
              <th className="px-3 text-right">P&L</th>
            </tr>
          </thead>
          <tbody>
            {assets.slice(0, 5).map(asset => (
              <AssetRow key={asset.id} asset={asset} onEdit={openEditAssetModal} onDelete={handleDeleteAsset} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderPortfolio = () => (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden min-h-[600px] animate-in slide-in-from-bottom-4 duration-500">
       <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              {activePortfolio?.name} 
              {!activePortfolio?.isMain && <span className="px-2 py-0.5 rounded text-xs bg-slate-800 text-slate-400">Scenario</span>}
            </h2>
            <p className="text-slate-400 text-sm mt-1">Live Market Data • {assets.length} Assets</p>
          </div>
          <button 
            onClick={openAddAssetModal}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-blue-900/20"
          >
            <Plus size={18} /> Add Position
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-400">
            <thead className="bg-slate-950 text-xs uppercase font-medium text-slate-500">
              <tr>
                <th className="px-4 py-4">Asset</th>
                <th className="px-3 text-right">Quantity</th>
                <th className="px-3 text-right">Avg Cost</th>
                <th className="px-3 text-right">Market Price</th>
                <th className="px-3 text-right">Market Value</th>
                <th className="px-3 text-right pr-6">Unrealized P&L</th>
                <th className="px-3"></th>
              </tr>
            </thead>
            <tbody>
              {assets.map(asset => (
                <AssetRow key={asset.id} asset={asset} onEdit={openEditAssetModal} onDelete={handleDeleteAsset} />
              ))}
            </tbody>
          </table>
          {assets.length === 0 && (
            <div className="p-16 text-center text-slate-500 flex flex-col items-center">
              <AlertTriangle className="mb-4 opacity-50" size={48} />
              <p>이 시나리오에는 자산이 없습니다.</p>
              <button onClick={openAddAssetModal} className="mt-4 text-blue-400 hover:underline">자산 추가하기</button>
            </div>
          )}
        </div>
    </div>
  );

  const renderBacktest = () => {
    if (!comparisonData) {
        return (
            <div className="flex justify-center items-center h-full text-slate-500">
                <RefreshCw className="animate-spin mr-2"/> Processing Backtest Data...
            </div>
        );
    }
    const { chartData, performances } = comparisonData;

    return (
      <div className="animate-in fade-in duration-500 h-full flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">Comparative Analysis</h2>
            <p className="text-slate-400 text-sm">Historical performance comparison of all scenarios vs S&P 500</p>
          </div>
        </div>

        {/* Multi-Line Chart */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl flex-1 min-h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ReLineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="date" hide />
              <YAxis 
                domain={['auto', 'auto']} 
                orientation="right" 
                tick={{fill: '#64748b', fontSize: 12}}
                tickFormatter={(val) => `${val.toFixed(0)}%`}
                label={{ value: 'Total Return %', angle: -90, position: 'insideRight' }}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }}
                itemSorter={(item) => (item.value as number) * -1}
                formatter={(value: number) => [`${value.toFixed(2)}%`, 'Return']}
              />
              <Legend verticalAlign="top" height={36}/>
              
              {/* Benchmark Line */}
              <Line name="S&P 500" type="monotone" dataKey="SPY" stroke="#64748b" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              
              {/* Portfolio Lines */}
              {portfolios.map(p => (
                <Line 
                  key={p.id}
                  name={p.name}
                  type="monotone" 
                  dataKey={p.id} 
                  stroke={p.color} 
                  strokeWidth={2} 
                  dot={false}
                />
              ))}
            </ReLineChart>
          </ResponsiveContainer>
        </div>

        {/* Performance Matrix */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
             <h3 className="text-lg font-semibold text-white">Performance Matrix (1Y)</h3>
          </div>
          <table className="w-full text-left text-sm text-slate-400">
            <thead className="bg-slate-950 text-xs uppercase font-medium text-slate-500">
              <tr>
                <th className="px-6 py-4">Strategy / Portfolio</th>
                <th className="px-4 text-right">Total Return</th>
                <th className="px-4 text-right">CAGR</th>
                <th className="px-4 text-right">Max Drawdown</th>
                <th className="px-4 text-right">Sharpe Ratio</th>
              </tr>
            </thead>
            <tbody>
              {performances.sort((a,b) => b.totalReturn - a.totalReturn).map(perf => (
                <tr key={perf.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{backgroundColor: perf.color}}></div>
                    <span className="font-medium text-slate-200">{perf.name}</span>
                  </td>
                  <td className={`px-4 text-right font-mono font-bold ${perf.totalReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {perf.totalReturn > 0 ? '+' : ''}{perf.totalReturn.toFixed(2)}%
                  </td>
                   <td className="px-4 text-right font-mono">
                    {perf.totalReturn.toFixed(2)}%
                  </td>
                  <td className="px-4 text-right font-mono text-rose-400">
                    -{perf.maxDrawdown.toFixed(2)}%
                  </td>
                  <td className="px-4 text-right font-mono text-blue-400">
                    {perf.sharpeRatio.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderAIInsights = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-500 h-full">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
            <BrainCircuit className="text-purple-500" /> 
            Macro Analysis
          </h2>
          <p className="text-slate-400 text-sm mb-6">
            현재 선택된 <strong>{activePortfolio?.name}</strong> 에 대하여 거시경제 스트레스 테스트를 수행합니다.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">SCENARIO PROMPT</label>
              <textarea 
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-200 focus:outline-none focus:border-purple-500 h-32 resize-none"
                placeholder="Ex: 연준이 금리를 동결하고 유가가 급등할 경우..."
                value={scenarioPrompt}
                onChange={(e) => setScenarioPrompt(e.target.value)}
              />
            </div>
            <button 
              onClick={runScenarioAnalysis}
              disabled={analyzing || !process.env.API_KEY}
              className="w-full bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white py-3 rounded-lg font-medium flex justify-center items-center gap-2 transition-all"
            >
              {analyzing ? <RefreshCw className="animate-spin" size={18} /> : 'Run Simulation'}
            </button>
          </div>
        </div>
      </div>
      <div className="lg:col-span-2">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-xl h-full min-h-[500px] overflow-y-auto">
          {analyzing ? (
             <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-4">
               <RefreshCw className="animate-spin text-purple-500" size={48} />
               <p>Analyst AI is processing...</p>
             </div>
          ) : scenarioResult ? (
            <div className="prose prose-invert prose-slate max-w-none">
              <h3 className="text-purple-400 font-mono text-sm mb-4">/// REPORT FOR: {activePortfolio?.name.toUpperCase()} ///</h3>
              <div className="whitespace-pre-wrap text-slate-300 leading-relaxed">{scenarioResult}</div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-600">
              <BrainCircuit size={64} className="mb-4 opacity-20" />
              <p>시나리오를 입력하고 분석을 시작하세요.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      
      {/* Sidebar */}
      <div className="w-20 lg:w-64 border-r border-slate-800 bg-slate-900/50 backdrop-blur-xl flex flex-col justify-between hidden md:flex">
        <div>
          <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-800">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white mr-0 lg:mr-3">A</div>
            <span className="font-bold text-lg text-white hidden lg:block tracking-tight">AlphaVantage</span>
          </div>
          
          <nav className="p-4 space-y-2">
            <button onClick={() => setActiveTab(TabView.DASHBOARD)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === TabView.DASHBOARD ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <LayoutDashboard size={20} />
              <span className="hidden lg:block font-medium">Dashboard</span>
            </button>
            <button onClick={() => setActiveTab(TabView.PORTFOLIO)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === TabView.PORTFOLIO ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <PieChart size={20} />
              <span className="hidden lg:block font-medium">Portfolio</span>
            </button>
            <button onClick={() => setActiveTab(TabView.BACKTEST)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === TabView.BACKTEST ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <History size={20} />
              <span className="hidden lg:block font-medium">Backtest</span>
            </button>
            <button onClick={() => setActiveTab(TabView.AI_INSIGHTS)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === TabView.AI_INSIGHTS ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <BrainCircuit size={20} />
              <span className="hidden lg:block font-medium">AI Analyst</span>
            </button>
          </nav>

          {/* Scenario Manager */}
          <div className="mt-4 px-6 hidden lg:block">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 uppercase">Portfolios</span>
              <button onClick={openCreateScenarioModal} className="text-slate-400 hover:text-white transition-colors"><Plus size={14}/></button>
            </div>
            <div className="space-y-1">
              {portfolios.map(p => (
                <div 
                  key={p.id}
                  onClick={() => setActivePortfolioId(p.id)}
                  className={`group flex items-center justify-between text-sm px-3 py-2 rounded-lg cursor-pointer transition-colors ${activePortfolioId === p.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/50'}`}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{backgroundColor: p.color}}></div>
                    <span className="truncate">{p.name}</span>
                  </div>
                  {!p.isMain && (
                    <button onClick={(e) => handleDeletePortfolio(e, p.id)} className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-500">
                      <Trash2 size={12}/>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 px-4 py-3 text-slate-500">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="hidden lg:block text-xs font-mono">MARKET OPEN</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm flex items-center justify-between px-6 lg:px-8 z-10">
          <div className="flex items-center gap-4 md:hidden">
             <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold">A</div>
          </div>
          <div className="flex items-center bg-slate-800/50 rounded-full px-4 py-2 border border-slate-700/50 w-64">
            <Search size={16} className="text-slate-400 mr-2" />
            <input type="text" placeholder="Search ticker..." className="bg-transparent border-none focus:outline-none text-sm w-full placeholder-slate-500"/>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-right hidden sm:block">
               <div className="text-xs text-slate-500">Selected Portfolio</div>
               <div className="text-sm font-semibold text-white">{activePortfolio?.name}</div>
             </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 border border-slate-700"></div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 relative">
          <div className="max-w-7xl mx-auto pb-10">
            {activeTab === TabView.DASHBOARD && renderDashboard()}
            {activeTab === TabView.PORTFOLIO && renderPortfolio()}
            {activeTab === TabView.BACKTEST && renderBacktest()}
            {activeTab === TabView.AI_INSIGHTS && renderAIInsights()}
          </div>
        </main>
      </div>

      {/* Reused Modal for Add Asset, Edit Asset, and Create Scenario */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={
          modalMode === 'ADD_ASSET' ? "Add Asset" : 
          modalMode === 'EDIT_ASSET' ? "Edit Position" : 
          "Create New Scenario"
        }
      >
        {modalMode === 'CREATE_SCENARIO' ? (
          <form onSubmit={handleScenarioSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Scenario Name</label>
              <input required value={scenarioName} onChange={e => setScenarioName(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:border-purple-500 outline-none" placeholder="e.g. Recession Hedge 2025" />
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg cursor-pointer" onClick={() => setCopyMain(!copyMain)}>
               <div className={`w-5 h-5 rounded border flex items-center justify-center ${copyMain ? 'bg-blue-600 border-blue-600' : 'border-slate-600'}`}>
                 {copyMain && <Check size={14} className="text-white"/>}
               </div>
               <span className="text-sm text-slate-300">Copy assets from Main Portfolio</span>
            </div>
            <button type="submit" className="w-full bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-lg font-medium mt-4">Create Scenario</button>
          </form>
        ) : (
          /* Asset Add/Edit Form */
          <>
            {modalMode === 'ADD_ASSET' && (
              <div className="flex gap-4 mb-6 p-1 bg-slate-950 rounded-lg">
                <button className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${addMethod === 'MANUAL' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`} onClick={() => setAddMethod('MANUAL')}>Manual Entry</button>
                <button className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${addMethod === 'IMAGE' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`} onClick={() => setAddMethod('IMAGE')}>AI Image Import</button>
              </div>
            )}

            {addMethod === 'MANUAL' ? (
              <form onSubmit={handleAssetFormSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Ticker Symbol</label>
                  <input required value={formSymbol} onChange={e => setFormSymbol(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none uppercase" placeholder="e.g. AAPL" disabled={modalMode === 'EDIT_ASSET'}/>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Quantity</label>
                    <input required type="number" value={formQty} onChange={e => setFormQty(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none" placeholder="0" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Avg Price ($)</label>
                    <input required type="number" value={formPrice} onChange={e => setFormPrice(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none" placeholder="0.00" />
                  </div>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-medium mt-4">{modalMode === 'ADD_ASSET' ? 'Confirm Entry' : 'Update Position'}</button>
              </form>
            ) : (
              <div className="text-center py-8 border-2 border-dashed border-slate-800 rounded-xl hover:border-slate-600 transition-colors">
                <input type="file" id="file-upload" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading}/>
                <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                  {uploading ? <RefreshCw className="animate-spin text-blue-500 mb-2" size={32} /> : <Upload className="text-slate-500 mb-2" size={32} />}
                  <span className="text-slate-300 font-medium">Click to Upload Screenshot</span>
                </label>
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}