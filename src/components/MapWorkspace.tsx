import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Polygon, Polyline, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { calculateSphericalArea, haversineDistance } from '../utils/geometry';
import { MeasurementControls } from './MeasurementControls';
import { LayerPanel } from './LayerPanel';
import { useMeasurements } from '../context/MeasurementContext';
import { Point } from '../types';
import { AREA_UNITS, convertDistance } from '../utils/units';
import { cn } from '../lib/utils';
import { Search, Loader2, HelpCircle, X, Locate } from 'lucide-react';

const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

function MapEvents({ onMapClick, enabled }: { onMapClick: (latlng: L.LatLng) => void, enabled: boolean }) {
  useMapEvents({
    click(e) {
      if (enabled) {
        onMapClick(e.latlng);
      }
    },
  });
  return null;
}

function MapSearch({ map }: { map: L.Map | null }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || !map) return;

    setLoading(true);
    setIsOpen(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`);
      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectResult = (result: any) => {
    if (!map) return;
    const { lat, lon } = result;
    map.setView([parseFloat(lat), parseFloat(lon)], 16);
    setIsOpen(false);
    setQuery(result.display_name.split(',')[0]);
  };

  return (
    <div className={cn("relative transition-all duration-300", isExpanded ? "w-40 sm:w-56" : "w-8")}>
      <form onSubmit={handleSearch} className="relative flex items-center h-8">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsExpanded(true)}
          onBlur={() => {
            if (!query) setIsExpanded(false);
            setTimeout(() => setIsOpen(false), 200);
          }}
          placeholder={isExpanded ? "Search..." : ""}
          className={cn(
            "w-full bg-slate-50 h-full rounded-lg border border-slate-100 outline-none focus:ring-2 ring-indigo-500/20 transition-all text-[11px] font-bold",
            isExpanded ? "pl-8 pr-8 opacity-100" : "pl-8 pr-0 opacity-0 cursor-pointer"
          )}
        />
        <button 
          type="button"
          onClick={() => {
            setIsExpanded(!isExpanded);
            if (!isExpanded) setTimeout(() => inputRef.current?.focus(), 100);
          }}
          className="absolute left-0 top-0 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors z-10"
        >
          <Search className="w-3.5 h-3.5" />
        </button>
        {loading && isExpanded && <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-indigo-500 animate-spin" />}
      </form>

      {isOpen && results.length > 0 && isExpanded && (
        <div className="absolute top-full mt-1.5 left-0 w-64 bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200 z-[6000]">
          {results.map((result, i) => (
            <button
              key={i}
              onMouseDown={() => selectResult(result)}
              className="w-full text-left px-3 py-2 text-[11px] hover:bg-slate-50 border-b border-slate-50 last:border-0 transition-colors"
            >
              <span className="block font-bold text-slate-700 line-clamp-1">{result.display_name.split(',')[0]}</span>
              <span className="block text-slate-400 line-clamp-1 mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis">{result.display_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function MapWorkspace() {
  const { 
    saveMeasurement, 
    preferredUnitId, 
    allUnits,
    activeMapPoints: points,
    setActiveMapPoints: setPoints,
    activeMapLayers: layers,
    setActiveMapLayers: setLayers,
    labelColor
  } = useMeasurements();
  
  // Local UI state
  const [selectedUnit, setSelectedUnit] = useState(preferredUnitId);
  const [mapType, setMapType] = useState<'standard' | 'satellite'>('satellite');
  const [isDrawing, setIsDrawing] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [map, setMap] = useState<L.Map | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Auto-fit bounds when layers change (e.g. from loading a saved measurement)
  useEffect(() => {
    if (map && layers.length > 0 && points.length === 0) {
      const allLayerPoints = layers.flatMap(l => l.points);
      if (allLayerPoints.length > 0) {
        const bounds = L.latLngBounds(allLayerPoints);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 18 });
      }
    }
  }, [map, layers, points.length]);

  useEffect(() => {
    const timer = setTimeout(() => setShowGuide(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  // Sync with global preference if needed, or just initialize with it.
  // The user said "consistently throughout all measurements", so maybe we should sync.
  useEffect(() => {
    setSelectedUnit(preferredUnitId);
  }, [preferredUnitId]);

  const handleMapClick = useCallback((latlng: L.LatLng) => {
    setPoints(prev => [...prev, latlng]);
  }, []);

  const handleUndo = () => {
    const next = points.slice(0, -1);
    setPoints(next);
  };
  const handleClear = () => setPoints([]);

  const currentAreaMeters = useMemo(() => calculateSphericalArea(points.map(p => ({ lat: p.lat, lng: p.lng }))), [points]);
  
  const layersAreaMeters = useMemo(() => {
    return layers.reduce((acc, layer) => {
      return acc + calculateSphericalArea(layer.points.map((p: any) => ({ lat: p.lat, lng: p.lng })));
    }, 0);
  }, [layers]);

  const totalAreaMeters = currentAreaMeters + layersAreaMeters;

  const unit = allUnits.find(u => u.id === selectedUnit) || allUnits[0];
  const displayArea = totalAreaMeters / unit.factor;

  const layerData = useMemo(() => {
    const targetUnit = allUnits.find(u => u.id === selectedUnit) || allUnits[0];
    return layers.map(layer => {
      const area = calculateSphericalArea(layer.points.map((p: any) => ({ lat: p.lat, lng: p.lng })));
      return { ...layer, area: area / targetUnit.factor };
    });
  }, [layers, selectedUnit, allUnits]);

  const handleAddLayer = () => {
    if (points.length < 3) return;
    const newLayer = {
      id: Math.random().toString(36).substr(2, 9),
      points: [...points],
      name: `Layer ${layers.length + 1}`
    };
    setLayers([...layers, newLayer]);
    setPoints([]);
    setIsDrawing(false);
    setShowLayers(true); // Show layers panel
  };

  const handleDeleteLayer = (id: string) => {
    setLayers(layers.filter(l => l.id !== id));
  };

  const perimeterInMeters = useMemo(() => {
    if (points.length < 2) return 0;
    // Perimeter only for current active points for real-time feedback
    let p = 0;
    for (let i = 0; i < points.length; i++) {
        const next = (i + 1) % points.length;
        if (i === points.length - 1) break; 
        p += haversineDistance(points[i], points[next]);
    }
    if (points.length > 2) {
        p += haversineDistance(points[points.length - 1], points[0]);
    }
    return p;
  }, [points]);

  const handleSave = async () => {
    // Collect all components
    let finalLayers = [...layers];
    const targetUnit = allUnits.find(u => u.id === selectedUnit) || allUnits[0];

    if (points.length >= 3) {
      finalLayers.push({ 
        id: Math.random().toString(36).substr(2, 9), 
        points: [...points], 
        name: 'Final Component' 
      });
    }

    if (finalLayers.length === 0) return;

    // Prepare layered data for saving
    const savedLayers = finalLayers.map(l => {
      const area = calculateSphericalArea(l.points.map((p: any) => ({ lat: p.lat, lng: p.lng })));
      return {
        id: l.id,
        name: l.name,
        points: l.points.map(p => ({ lat: p.lat, lng: p.lng })),
        area: area / targetUnit.factor
      };
    });

    const savePayload: any = {
      title: `Map Measurement ${new Date().toLocaleDateString()}`,
      points: finalLayers[0].points.map(p => ({ lat: p.lat, lng: p.lng })), 
      layers: savedLayers,
      area: displayArea,
      perimeter: perimeterInMeters * 3.28084,
      unit: selectedUnit || preferredUnitId || 'shotok',
      perimeterUnit: 'ft',
      mode: 'map',
    };

    if (map) {
      savePayload.mapCenter = { lat: map.getCenter().lat, lng: map.getCenter().lng };
      savePayload.mapZoom = map.getZoom();
    }

    try {
      await saveMeasurement(savePayload);
      setLayers([]);
      setPoints([]);
      setShowLayers(false);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div ref={workspaceRef} className="relative w-full h-full overflow-hidden">
      <MeasurementControls 
        area={displayArea}
        perimeter={perimeterInMeters * 3.28084}
        onUndo={handleUndo}
        onClear={handleClear}
        selectedUnit={selectedUnit}
        onUnitChange={setSelectedUnit}
        isDrawing={isDrawing}
        onToggleButton={() => setIsDrawing(!isDrawing)}
        searchElement={<MapSearch map={map} />}
        perimeterUnit="ft"
        onSave={handleSave}
        canSave={points.length >= 3 || layers.length > 0}
        onAddLayer={handleAddLayer}
        onToggleLayers={() => setShowLayers(!showLayers)}
        layerCount={layers.length}
      />

      {showLayers && (
        <LayerPanel 
          layers={layerData}
          activeArea={points.length >= 3 ? currentAreaMeters / unit.factor : 0}
          onDelete={handleDeleteLayer}
          onClose={() => setShowLayers(false)}
          unitSymbol={unit.symbol}
          selectedLayerId={selectedLayerId}
          onSelectLayer={setSelectedLayerId}
        />
      )}

      <MapContainer 
        center={[20.5937, 78.9629]} 
        zoom={5} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        ref={setMap}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={mapType === 'satellite' 
            ? "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}" 
            : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          }
        />
        <MapEvents onMapClick={handleMapClick} enabled={isDrawing} />
        
        {/* Static Layers */}
        {layers.map(layer => {
          const isSelected = selectedLayerId === layer.id;
          return (
            <React.Fragment key={layer.id}>
              <Polygon 
                positions={layer.points}
                eventHandlers={{
                  click: (e) => {
                    L.DomEvent.stopPropagation(e);
                    setSelectedLayerId(isSelected ? null : layer.id);
                  }
                }}
                pathOptions={{ 
                    color: isSelected ? '#4f46e5' : '#64748b', 
                    fillColor: isSelected ? '#4f46e5' : '#cbd5e1', 
                    fillOpacity: isSelected ? 0.3 : 0.1,
                    weight: isSelected ? 2 : 1.5,
                    dashArray: isSelected ? undefined : '4, 4'
                }} 
              />
              {isSelected && layer.points.map((p1: any, i: number) => {
                const p2 = layer.points[(i + 1) % layer.points.length];
                const distMeters = haversineDistance(p1, p2);
                const distFeet = convertDistance(distMeters, 'm', 'ft');
                const midLat = (p1.lat + p2.lat) / 2;
                const midLng = (p1.lng + p2.lng) / 2;

                const bgClass = labelColor === '#eab308' || labelColor === '#ffffff' 
                  ? 'bg-slate-950/95 border-slate-800 text-shadow-sm shadow-xl' 
                  : 'bg-white/95 border-slate-200 shadow-md';
                const textShadow = labelColor === '#ffffff' 
                  ? 'text-shadow: 0 1px 2px rgba(0,0,0,0.8);' 
                  : '';

                return (
                  <Marker
                    key={`layer-label-${layer.id}-${i}`}
                    position={[midLat, midLng]}
                    icon={L.divIcon({
                      className: 'bg-transparent',
                      html: `<div class="${bgClass} text-xs font-black px-2 py-1 rounded-md whitespace-nowrap -translate-x-1/2 -translate-y-1/2 border scale-110 flex items-center justify-center font-mono" style="color: ${labelColor}; ${textShadow}">
                        ${distFeet.toLocaleString(undefined, { maximumFractionDigits: 1 })} ft
                      </div>`
                    })}
                  />
                );
              })}
            </React.Fragment>
          );
        })}

        {points.length > 2 && (
          <Polygon 
            positions={points} 
            pathOptions={{ 
                color: '#4f46e5', 
                fillColor: '#4f46e5', 
                fillOpacity: 0.3,
                weight: 1.5
            }} 
          />
        )}
        
        {points.length === 2 && (
          <Polyline positions={points} pathOptions={{ color: '#4f46e5', weight: 1.5 }} />
        )}

        {points.map((p, i) => (
          <Marker 
            key={i} 
            position={p} 
            draggable={true}
            eventHandlers={{
                dragend: (e) => {
                    const marker = e.target;
                    const position = marker.getLatLng();
                    setPoints(prev => {
                        const next = [...prev];
                        next[i] = position;
                        return next;
                    });
                }
            }}
          />
        ))}

        {/* Segment Labels */}
        {points.length >= 2 && points.map((p1, i) => {
          const p2 = points[(i + 1) % points.length];
          // Don't show closing segment for 2 points (as it overlaps with the polyline)
          if (points.length === 2 && i === 1) return null;
          
          const distMeters = haversineDistance(p1, p2);
          const distFeet = convertDistance(distMeters, 'm', 'ft');
          const midLat = (p1.lat + p2.lat) / 2;
          const midLng = (p1.lng + p2.lng) / 2;

          const bgClass = labelColor === '#eab308' || labelColor === '#ffffff' 
            ? 'bg-slate-950/95 border-slate-800 text-shadow-sm shadow-xl' 
            : 'bg-white/95 border-slate-200 shadow-md';
          const textShadow = labelColor === '#ffffff' 
            ? 'text-shadow: 0 1px 2px rgba(0,0,0,0.8);' 
            : '';

          return (
            <Marker
              key={`label-${i}`}
              position={[midLat, midLng]}
              icon={L.divIcon({
                className: 'bg-transparent',
                html: `<div class="${bgClass} text-xs font-black px-2 py-1 rounded-md whitespace-nowrap -translate-x-1/2 -translate-y-1/2 border flex items-center justify-center font-mono" style="color: ${labelColor}; ${textShadow}">
                  ${distFeet.toLocaleString(undefined, { maximumFractionDigits: 1 })} ft
                </div>`
              })}
            />
          );
        })}
      </MapContainer>

      {/* Map Actions (Location, Styles) */}
      <div className="absolute bottom-24 md:bottom-10 right-4 md:right-10 z-[6000] flex flex-col gap-3 scale-75 md:scale-100 origin-bottom-right">
        {/* My Location Button */}
        <button 
          onClick={() => {
            if (map) {
              setLocationError(null);
              map.locate({ setView: true, maxZoom: 18, enableHighAccuracy: true, timeout: 10000 });
              map.once('locationfound', (e) => {
                L.marker(e.latlng).addTo(map)
                  .bindPopup('You are here')
                  .openPopup();
              });
              map.once('locationerror', (e) => {
                const message = e.code === 1
                  ? 'Location permission was denied. Enable location access to use this feature.'
                  : e.message || 'Unable to get your location.';
                setLocationError(message);
                window.setTimeout(() => setLocationError(null), 4000);
              });
            }
          }}
          className="p-3 bg-white text-indigo-600 rounded-xl shadow-xl border border-slate-100 hover:bg-slate-50 transition-all flex items-center justify-center group"
          title="My Location"
        >
          <Locate className="w-6 h-6 group-active:scale-90 transition-transform" />
        </button>

        <div className="flex flex-col gap-2">
          <button 
            onClick={() => setMapType('standard')}
            className={cn(
              "p-2 bg-white rounded-lg shadow-lg border-2 transition-all",
              mapType === 'standard' ? "border-indigo-600 ring-2 ring-indigo-200" : "border-transparent"
            )}
          >
            <img src="https://maps.gstatic.com/tactile/pane/default_campaign_2x.png" className="w-10 h-10 md:w-12 md:h-12 rounded object-cover" />
            <span className="text-[10px] font-bold mt-1 block">Map</span>
          </button>
          <button 
            onClick={() => setMapType('satellite')}
            className={cn(
              "p-2 bg-white rounded-lg shadow-lg border-2 transition-all",
              mapType === 'satellite' ? "border-indigo-600 ring-2 ring-indigo-200" : "border-transparent"
            )}
          >
            <img src="https://maps.gstatic.com/tactile/pane/satellite_campaign_2x.png" className="w-10 h-10 md:w-12 md:h-12 rounded object-cover" />
            <span className="text-[10px] font-bold mt-1 block">Satellite</span>
          </button>
        </div>
      </div>

      {locationError && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[7000] max-w-[90vw] rounded-xl border border-amber-200 bg-amber-50/95 px-4 py-2 text-xs font-medium text-amber-800 shadow-lg backdrop-blur">
          {locationError}
        </div>
      )}

      <div className={cn(
        "absolute bottom-24 md:bottom-28 left-4 md:left-8 p-4 bg-white/80 backdrop-blur rounded-2xl border border-white/20 text-[10px] text-slate-500 max-w-[calc(100%-120px)] sm:max-w-xs transition-all duration-1000 z-[6000]",
        showGuide ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      )}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-slate-800 font-bold">
             <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
             Guide
          </div>
          <button onClick={() => setShowGuide(false)} className="text-slate-400 hover:text-slate-600">
            <X className="w-3 h-3" />
          </button>
        </div>
        Enable the "Mark" tool (plus icon), and click on the map to define the corners of your area. Markers can be dragged to adjust boundaries.
      </div>
    </div>
  );
}
