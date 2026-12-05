import React, { useState } from 'react';
import { AREA_UNITS } from '../utils/units';
import { Calculator, ArrowRightLeft } from 'lucide-react';

export function UnitConverter() {
  const [value, setValue] = useState<number>(1);
  const [fromUnit, setFromUnit] = useState('acre');
  const [toUnit, setToUnit] = useState('sqm');

  const from = AREA_UNITS.find(u => u.id === fromUnit)!;
  const to = AREA_UNITS.find(u => u.id === toUnit)!;

  const result = (value * from.factor) / to.factor;

  return (
    <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
          <Calculator className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Unit Converter</h2>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Value</label>
          <input 
            type="number"
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="w-full text-3xl font-mono px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 transition-all"
          />
        </div>

        <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-4">
          <div className="space-y-2">
             <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">From</label>
             <select 
               value={fromUnit}
               onChange={(e) => setFromUnit(e.target.value)}
               className="w-full bg-white border border-slate-200 p-3 rounded-xl outline-none focus:ring-2 ring-indigo-100"
             >
                {AREA_UNITS.map(u => <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>)}
             </select>
          </div>

          <div className="pt-6">
            <button 
              onClick={() => {
                setFromUnit(toUnit);
                setToUnit(fromUnit);
              }}
              className="p-3 bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-indigo-600 rounded-full transition-all"
            >
              <ArrowRightLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
             <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">To</label>
             <select 
               value={toUnit}
               onChange={(e) => setToUnit(e.target.value)}
               className="w-full bg-white border border-slate-200 p-3 rounded-xl outline-none focus:ring-2 ring-indigo-100"
             >
                {AREA_UNITS.map(u => <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>)}
             </select>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-50">
           <div className="p-6 bg-slate-900 rounded-3xl text-white">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Resulting Area</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-mono font-bold tracking-tight">
                  {result.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                </span>
                <span className="text-xl text-indigo-400 font-bold">{to.symbol}</span>
              </div>
              <div className="mt-4 text-xs text-slate-500 font-medium italic">
                1 {from.name} = {(from.factor / to.factor).toLocaleString(undefined, { maximumFractionDigits: 6 })} {to.name}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
