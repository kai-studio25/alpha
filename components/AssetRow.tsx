import React from 'react';
import { Asset } from '../types';
import { TrendingUp, TrendingDown, Edit2, Trash2 } from 'lucide-react';

interface AssetRowProps {
  asset: Asset;
  onEdit: (asset: Asset) => void;
  onDelete: (id: string) => void;
}

export const AssetRow: React.FC<AssetRowProps> = ({ asset, onEdit, onDelete }) => {
  const marketValue = asset.currentPrice * asset.quantity;
  const costBasis = asset.avgPrice * asset.quantity;
  const gainLoss = marketValue - costBasis;
  const gainLossPercent = costBasis !== 0 ? (gainLoss / costBasis) * 100 : 0;
  const isProfit = gainLoss >= 0;

  // Safety checks for display
  const displayGainLossPercent = isNaN(gainLossPercent) ? 0 : gainLossPercent;
  const displayGainLoss = isNaN(gainLoss) ? 0 : gainLoss;

  return (
    <tr className="border-b border-slate-800 hover:bg-slate-900/80 transition-colors group">
      <td className="py-4 pl-4 pr-3">
        <div className="flex items-center gap-3">
          <div className={`w-1 h-10 rounded-full ${isProfit ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
          <div>
            <div className="font-bold text-slate-100 flex items-center gap-2">
              {asset.symbol}
            </div>
            <div className="text-xs text-slate-500">{asset.name}</div>
          </div>
        </div>
      </td>
      <td className="px-3 text-right font-mono text-slate-300">
        {asset.quantity.toLocaleString()}
      </td>
      <td className="px-3 text-right font-mono text-slate-300">
        ${asset.avgPrice.toFixed(2)}
      </td>
      <td className="px-3 text-right font-mono">
        <div className="text-slate-100">${asset.currentPrice.toFixed(2)}</div>
        <div className={`text-xs ${asset.dailyChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
          {asset.dailyChange >= 0 ? '+' : ''}{asset.dailyChange.toFixed(2)}%
        </div>
      </td>
      <td className="px-3 text-right font-mono text-slate-100">
        ${marketValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="px-3 text-right font-mono">
        <div className={`flex items-center justify-end gap-1 ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
          {isProfit ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{displayGainLossPercent.toFixed(2)}%</span>
        </div>
        <div className={`text-xs text-right ${isProfit ? 'text-emerald-500/50' : 'text-rose-500/50'}`}>
          {displayGainLoss >= 0 ? '+' : ''}${displayGainLoss.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </div>
      </td>
      <td className="px-3 text-right">
        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => onEdit(asset)}
            className="p-2 bg-slate-800 hover:bg-blue-600 text-slate-400 hover:text-white rounded-lg transition-colors"
            title="Edit Holding"
          >
            <Edit2 size={14} />
          </button>
          <button 
            onClick={() => onDelete(asset.id)}
            className="p-2 bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white rounded-lg transition-colors"
            title="Delete Holding"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
};