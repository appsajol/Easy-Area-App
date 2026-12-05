import React from 'react';
import { 
  RotateCcw, 
  Trash2, 
  Plus, 
  Ruler,
  Layers as LayersIcon
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useMeasurements } from '../context/MeasurementContext';

interface MeasurementControlsProps {
  area: number;
  perimeter: number;
  onUndo: () => void;
  onClear: () => void;
  selectedUnit: string;
  onUnitChange: (unit: string) => void;
  isDrawing: boolean;
  onToggleButton: () => void;
  searchElement?: React.ReactNode;
  onCalibrate?: () => void;
  isCalibrating?: boolean;
  perimeterUnit?: string;
  onSave?: () => void;
  canSave?: boolean;
  onAddLayer?: () => void;
  onToggleLayers?: () => void;
  layerCount?: number;
}

export function MeasurementControls({ 
  area, 
  perimeter, 
  onUndo, 
  onClear, 
  selectedUnit, 
  onUnitChange,
  isDrawing,
  onToggleButton,
  searchElement,
  onCalibrate,
  isCalibrating,
  perimeterUnit = 'ft',
  onSave,
  canSave = false,
  onAddLayer,
  onToggleLayers,
  layerCount = 0
}: MeasurementControlsProps) {

  const { allUnits } = useMeasurements();
  const unit = allUnits.find(u => u.id === selectedUnit) || allUnits[0];

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white/95 backdrop-blur shadow-xl border border-slate-200/50 p-1 rounded-xl z-[6000] max-w-[95vw]">
      {searchElement && (
        <>
          <div className="flex-shrink-0">
            {searchElement}
          </div>
          <div className="w-px h-5 bg-slate-200 mx-0.5" />
        </>
      )}

      <div className="flex items-center gap-0.5 p-0.5 bg-slate-50 rounded-lg border border-slate-100">
        <button 
          onClick={onToggleButton}
          className={cn(
            "p-1.5 rounded-md transition-all",
            isDrawing ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:bg-white hover:text-indigo-600"
          )}
          title={isDrawing ? "Disable marking" : "Enable marking"}
        >
          <Plus className={cn("w-3.5 h-3.5", isDrawing && "rotate-45")} />
        </button>

        {onCalibrate && (
          <button 
            onClick={onCalibrate}
            className={cn(
              "p-1.5 rounded-md transition-all",
              isCalibrating ? "bg-amber-500 text-white shadow-sm" : "text-slate-500 hover:bg-white hover:text-amber-600"
            )}
            title="Set Scale (Calibrate)"
          >
            <Ruler className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="w-px h-5 bg-slate-200 mx-0.5" />

      <div className="flex items-center gap-2 px-2 md:px-2.5 py-1 bg-indigo-600 rounded-lg text-white shadow-md ring-1 ring-white/10">
        <div className="flex items-center gap-1 md:gap-1.5">
          <span className="hidden xs:inline text-[6px] uppercase font-black tracking-tighter text-indigo-200">Area</span>
          <span className="text-[10px] md:text-[11px] font-mono font-bold whitespace-nowrap tabular-nums">
            {area.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })} <span className="text-[7px] text-indigo-300 font-medium">{unit.symbol}</span>
          </span>
        </div>
        <div className="w-px h-3 bg-white/20" />
        <div className="flex items-center gap-1 md:gap-1.5">
          <span className="hidden xs:inline text-[6px] uppercase font-black tracking-tighter text-indigo-200">Perim</span>
          <span className="text-[10px] md:text-[11px] font-mono font-bold whitespace-nowrap tabular-nums">
            {perimeter.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 1 })} <span className="text-[7px] text-indigo-300 font-medium">{perimeterUnit}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-0.5 p-0.5 bg-slate-50 rounded-lg border border-slate-100">
        {onSave && (
          <button 
            onClick={onSave}
            disabled={!canSave}
            className={cn(
              "px-3 py-1.5 rounded-md text-[10px] font-bold transition-all flex items-center gap-1",
              canSave ? "bg-white text-slate-700 shadow-sm hover:text-indigo-600 active:scale-95 border border-slate-200" : "opacity-40 grayscale cursor-not-allowed"
            )}
          >
            Save
          </button>
        )}
        
        {onToggleLayers && (
          <button 
            onClick={onToggleLayers}
            className="p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600 rounded-md transition-all relative"
            title="Manage Layers"
          >
            <LayersIcon className="w-3.5 h-3.5" />
            {layerCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-indigo-600 text-white text-[7px] font-black flex items-center justify-center rounded-full ring-2 ring-white">
                {layerCount}
              </span>
            )}
          </button>
        )}
      </div>

      {onAddLayer && (
        <div className="flex items-center gap-0.5 p-0.5 bg-slate-50 rounded-lg border border-slate-100">
          <button 
            onClick={onAddLayer}
            disabled={!canSave}
            className={cn(
              "px-3 py-1.5 rounded-md text-[10px] font-bold transition-all flex items-center gap-1",
              canSave ? "bg-white text-indigo-600 shadow-sm hover:bg-indigo-50 active:scale-95 border border-indigo-200" : "opacity-40 grayscale cursor-not-allowed"
            )}
            title="Add as New Layer"
          >
            Add Layer
          </button>
        </div>
      )}

      <div className="flex items-center gap-0.5 p-0.5 bg-slate-50 rounded-lg border border-slate-100">
        <button 
          onClick={onUndo}
          className="p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600 rounded-md transition-all"
          title="Undo"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
        <button 
          onClick={onClear}
          className="p-1.5 text-slate-500 hover:bg-white hover:text-red-600 rounded-md transition-all"
          title="Clear all"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>

      <select 
        value={selectedUnit}
        onChange={(e) => onUnitChange(e.target.value)}
        className="bg-slate-50 text-slate-700 text-[9px] font-bold px-1.5 py-1 rounded-lg outline-none border border-slate-100 focus:border-indigo-500 transition-all cursor-pointer appearance-none min-w-[36px] text-center"
      >
        {allUnits.map(u => (
          <option key={u.id} value={u.id}>
            {u.symbol}
          </option>
        ))}
      </select>
    </div>
  );
}
