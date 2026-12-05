import React, { useState, useEffect } from 'react';
import { useMeasurements } from '../context/MeasurementContext';
import { Square, Triangle, Circle, Hexagon, Info, Save, RotateCcw, Share2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { convertArea } from '../utils/units';

type ShapeType = 'square' | 'rectangle' | 'triangle' | 'trapezoid' | 'circle' | 'ellipse' | 'rhombus' | 'custom';

interface ShapeInput {
  label: string;
  key: string;
  unit: string;
}

export function GeometricCalculator() {
  const { allUnits, preferredUnitId, saveMeasurement } = useMeasurements();
  const [shape, setShape] = useState<ShapeType>('rectangle');
  const [numCorners, setNumCorners] = useState<number>(4);
  const [inputs, setInputs] = useState<Record<string, number>>({
    width: 0,
    length: 0,
    base: 0,
    height: 0,
    radius: 0,
    a: 0,
    b: 0,
    // Dynamic keys will be added here
  });
  const [resultSqFt, setResultSqFt] = useState<number>(0);

  const shapes: { id: ShapeType; label: string; icon: any; inputs?: ShapeInput[] }[] = [
    { 
      id: 'square', 
      label: 'Square', 
      icon: Square, 
      inputs: [{ label: 'Side Length', key: 'length', unit: 'ft' }] 
    },
    { 
      id: 'rectangle', 
      label: 'Rectangle', 
      icon: Square, 
      inputs: [
        { label: 'Length', key: 'length', unit: 'ft' },
        { label: 'Width', key: 'width', unit: 'ft' }
      ] 
    },
    { 
      id: 'triangle', 
      label: 'Triangle', 
      icon: Triangle, 
      inputs: [
        { label: 'Base', key: 'base', unit: 'ft' },
        { label: 'Height', key: 'height', unit: 'ft' }
      ] 
    },
    { 
      id: 'trapezoid', 
      label: 'Trapezoid', 
      icon: Hexagon, 
      inputs: [
        { label: 'Top Base (a)', key: 'a', unit: 'ft' },
        { label: 'Bottom Base (b)', key: 'b', unit: 'ft' },
        { label: 'Height', key: 'height', unit: 'ft' }
      ] 
    },
    { 
      id: 'circle', 
      label: 'Circle', 
      icon: Circle, 
      inputs: [{ label: 'Radius', key: 'radius', unit: 'ft' }] 
    },
    {
      id: 'custom',
      label: 'Custom',
      icon: Hexagon,
    }
  ];

  const calculateTriangleArea = (a: number, b: number, c: number) => {
    if (a <= 0 || b <= 0 || c <= 0) return 0;
    if (a + b <= c || a + c <= b || b + c <= a) return 0;
    const s = (a + b + c) / 2;
    return Math.sqrt(s * (s - a) * (s - b) * (s - c));
  };

  useEffect(() => {
    let area = 0;
    if (shape === 'custom') {
      // Triangulation method for n-sided polygon
      // We divide it into n-2 triangles
      // Triangle 1: s1, s2, d1
      // Triangle 2: d1, s3, d2
      // ...
      // Triangle last: d(n-3), s(n-1), sn
      
      if (numCorners === 3) {
        area = calculateTriangleArea(inputs.s1 || 0, inputs.s2 || 0, inputs.s3 || 0);
      } else {
        // Triangle 1
        area += calculateTriangleArea(inputs.s1 || 0, inputs.s2 || 0, inputs.d1 || 0);
        
        // Intermediate triangles
        for (let i = 1; i < numCorners - 3; i++) {
          area += calculateTriangleArea(inputs[`d${i}`] || 0, inputs[`s${i + 2}`] || 0, inputs[`d${i + 1}`] || 0);
        }
        
        // Final triangle
        area += calculateTriangleArea(inputs[`d${numCorners - 3}`] || 0, inputs[`s${numCorners - 1}`] || 0, inputs[`s${numCorners}`] || 0);
      }
    } else {
      switch (shape) {
        case 'square':
          area = inputs.length * inputs.length;
          break;
        case 'rectangle':
          area = inputs.length * inputs.width;
          break;
        case 'triangle':
          area = 0.5 * inputs.base * inputs.height;
          break;
        case 'trapezoid':
          area = 0.5 * (inputs.a + inputs.b) * inputs.height;
          break;
        case 'circle':
          area = Math.PI * inputs.radius * inputs.radius;
          break;
      }
    }
    setResultSqFt(area);
  }, [shape, inputs, numCorners]);

  const handleInputChange = (key: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setInputs(prev => ({ ...prev, [key]: numValue }));
  };

  const currentShape = shapes.find(s => s.id === shape);
  const preferredUnit = allUnits.find(u => u.id === preferredUnitId) || allUnits[0];

  const handleSave = () => {
    if (resultSqFt <= 0) return;
    
    // Convert SqFt to the preferred unit (which uses factor to SqM)
    // 1 SqFt = 0.092903 SqM
    const areaSqM = resultSqFt * 0.092903;
    const finalAreaValue = areaSqM / (preferredUnit?.factor || 1);

    const title = shape === 'custom' 
      ? `${numCorners}-Sided Irregular Plot Calculation`
      : `${shape.charAt(0).toUpperCase() + shape.slice(1)} Plot Calculation`;

    saveMeasurement({
      title,
      points: [], // Not map-based
      area: finalAreaValue,
      perimeter: 0, 
      unit: preferredUnitId,
      perimeterUnit: 'ft',
      mode: 'map', 
    });
  };

  const renderInputs = () => {
    if (shape === 'custom') {
      const sides = Array.from({ length: numCorners }, (_, i) => ({
        label: `Side ${i + 1}`,
        key: `s${i + 1}`,
        unit: 'ft'
      }));
      const diagonals = Array.from({ length: Math.max(0, numCorners - 3) }, (_, i) => ({
        label: `Diagonal ${i + 1}`,
        key: `d${i + 1}`,
        unit: 'ft'
      }));

      return (
        <div className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/50 mb-4">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Number of Corners: {numCorners}</label>
            <input 
              type="range"
              min="3"
              max="10"
              value={numCorners}
              onChange={(e) => setNumCorners(parseInt(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between mt-2 px-1">
              {[3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                <span key={n} className={cn("text-[9px] font-bold", numCorners === n ? "text-indigo-600 scale-125 transition-all" : "text-slate-300")}>{n}</span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sides.map((input) => (
              <div key={input.key} className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">{input.label}</label>
                <div className="relative group">
                  <input
                    type="number"
                    placeholder="0.00"
                    value={inputs[input.key] || ''}
                    onChange={(e) => handleInputChange(input.key, e.target.value)}
                    className="w-full bg-slate-50 border-2 border-transparent focus:bg-white focus:border-indigo-600 focus:ring-0 rounded-2xl p-4 text-xs font-bold text-slate-800 transition-all placeholder:text-slate-300"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-black text-slate-400">FT</div>
                </div>
              </div>
            ))}
            {diagonals.map((input) => (
              <div key={input.key} className="space-y-2">
                <label className="text-[10px] font-black text-indigo-500 uppercase tracking-widest ml-1">{input.label}</label>
                <div className="relative group">
                  <input
                    type="number"
                    placeholder="Internal line"
                    value={inputs[input.key] || ''}
                    onChange={(e) => handleInputChange(input.key, e.target.value)}
                    className="w-full bg-indigo-50/30 border-2 border-transparent focus:bg-white focus:border-indigo-600 focus:ring-0 rounded-2xl p-4 text-xs font-bold text-slate-800 transition-all placeholder:text-slate-300"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-black text-slate-400">FT</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-6 relative z-10">
        {currentShape?.inputs?.map((input) => (
          <div key={input.key} className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">{input.label}</label>
            <div className="relative group">
              <input
                type="number"
                placeholder="0.00"
                value={inputs[input.key] || ''}
                onChange={(e) => handleInputChange(input.key, e.target.value)}
                className="w-full bg-slate-50 border-2 border-transparent focus:bg-white focus:border-indigo-600 focus:ring-0 rounded-2xl p-4 text-lg font-bold text-slate-800 transition-all placeholder:text-slate-300"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 px-2 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-black text-slate-400">
                FT
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 md:gap-8 p-4 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">Shape Calculator</h1>
          <p className="text-slate-500 font-medium text-sm">Calculate plot area by dimensions</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              setInputs({});
            }}
            className="p-3 bg-white/50 hover:bg-white text-slate-500 rounded-2xl border border-slate-200 transition-all flex items-center gap-2 group"
          >
            <RotateCcw className="w-4 h-4 group-active:rotate-180 transition-transform" />
            <span className="text-[10px] font-black uppercase tracking-widest leading-none">Reset</span>
          </button>
          <button 
            disabled={resultSqFt <= 0}
            onClick={handleSave}
            className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg shadow-indigo-100 transition-all flex items-center gap-2 disabled:opacity-50 disabled:grayscale group"
          >
            <Save className="w-4 h-4 group-active:scale-110 transition-transform" />
            <span className="text-[10px] font-black uppercase tracking-widest leading-none">Save Result</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        {/* Left Panel: Shape Selection & Inputs */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Select Plot Type</h3>
            <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {shapes.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setShape(s.id)}
                  className={cn(
                    "flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all group",
                    shape === s.id 
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-100" 
                      : "bg-slate-50 border-transparent text-slate-400 hover:bg-white hover:border-slate-200 hover:text-slate-600"
                  )}
                >
                  <s.icon className={cn("w-6 h-6 transition-transform", shape === s.id ? "" : "group-hover:scale-110")} />
                  <span className="text-[10px] font-black uppercase tracking-widest">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200/60 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/50 rounded-bl-[100%] -translate-y-8 translate-x-8 pointer-events-none" />
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-8 relative z-10">
              {shape === 'custom' ? 'Plot Measurements' : 'Enter Dimensions (ft)'}
            </h3>
            {renderInputs()}
          </div>
        </div>

        {/* Right Panel: Result & Conversions */}
        <div className="space-y-6">
          <div className="bg-indigo-600 p-8 rounded-[2rem] text-white shadow-2xl shadow-indigo-100 relative overflow-hidden flex flex-col justify-between min-h-[300px]">
             {/* Decorative Background */}
             <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
             <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

             <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 bg-indigo-300 rounded-full animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-200">Live Calculation</span>
                </div>
                <h2 className="text-sm font-bold text-indigo-100 mb-1">Total Plot Area</h2>
                <div className="flex items-baseline gap-2">
                  <span className="text-6xl font-black tracking-tighter tabular-nums drop-shadow-sm">
                    {resultSqFt.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-xl font-bold opacity-60">Sq Ft</span>
                </div>
             </div>

             <div className="relative z-10 grid grid-cols-2 gap-4 mt-8 pt-8 border-t border-white/10">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-1">Decimal</p>
                   <p className="text-2xl font-black tabular-nums">
                    {(resultSqFt / 435.6).toLocaleString(undefined, { maximumFractionDigits: 3 })}
                   </p>
                </div>
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-1">Acre</p>
                   <p className="text-2xl font-black tabular-nums">
                    {(resultSqFt / 43560).toLocaleString(undefined, { maximumFractionDigits: 5 })}
                   </p>
                </div>
             </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200/60 shadow-sm">
             <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Cottah Conversion</h3>
                <div className="px-2 py-1 bg-amber-50 text-amber-600 rounded-lg text-[10px] font-black uppercase">Most Popular</div>
             </div>
             
             <div className="flex items-center gap-6 p-6 bg-slate-50 border border-slate-100 rounded-[1.5rem] group hover:border-amber-200 transition-all">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-slate-100 text-amber-500 group-hover:scale-110 transition-transform">
                   <div className="text-xl font-black">গ</div>
                </div>
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Estimated Square Cottah</p>
                   <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-black text-slate-800 tabular-nums">
                        {(resultSqFt / 720).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </span>
                      <span className="font-bold text-slate-400 uppercase tracking-widest text-xs">Katha</span>
                   </div>
                </div>
             </div>

             <div className="mt-6 flex items-start gap-3 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100/50">
                <Info className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <p className="text-[10px] text-indigo-700 leading-normal font-medium">
                  Default conversion used: <strong>1 Cottah = 720 Square Feet</strong>. This is common in West Bengal and Bangladesh, but can vary by region. Adjust in settings if needed.
                </p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
