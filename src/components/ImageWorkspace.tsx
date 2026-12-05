import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, HelpCircle, Ruler, Trash2, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { MapContainer, ImageOverlay, Polygon, Polyline, Marker, useMapEvents, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { cn } from '../lib/utils';
import { calculateArea, calculatePerimeter } from '../utils/geometry';
import { MeasurementControls } from './MeasurementControls';
import { LayerPanel } from './LayerPanel';
import { AREA_UNITS } from '../utils/units';
import { useMeasurements } from '../context/MeasurementContext';
import { resizeAndCompressImage } from '../utils/imageOptimizer';
import { UploadedMap } from '../types';

const DEFAULT_MAPS: UploadedMap[] = [
  {
    id: 'default-joyra-67',
    name: 'Joyra-67',
    url: '/assets/aistudio/Untitled_design_19dd4d69.jpeg',
    width: 3721,
    height: 4746,
    timestamp: Date.now(),
    userId: 'default',
    isDefault: true
  }
];

// Fix for default marker icons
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

function ImageMapEvents({ onMapClick, enabled }: { onMapClick: (latlng: L.LatLng) => void, enabled: boolean }) {
  useMapEvents({
    click(e) {
      if (enabled) {
        onMapClick(e.latlng);
      }
    },
  });
  return null;
}

function ImageMapInstance({ onMapReady }: { onMapReady: (map: L.Map) => void }) {
  const map = useMap();
  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);
  return null;
}

export function ImageWorkspace() {
  const { 
    saveMeasurement, 
    preferredUnitId, 
    allUnits,
    activeImage,
    setActiveImage,
    activeImagePoints: points,
    setActiveImagePoints: setPoints,
    activeImageLayers: layers,
    setActiveImageLayers: setLayers,
    pixelsPerFoot,
    setPixelsPerFoot,
    labelColor,
    uploadedMaps,
    addUploadedMap,
    deleteUploadedMap,
    setNotification
  } = useMeasurements();
  
  // Local state for temporary UI elements
  const [selectedUnit, setSelectedUnit] = useState(preferredUnitId);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [calibrationPoints, setCalibrationPoints] = useState<L.LatLng[]>([]);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [calibrationLength, setCalibrationLength] = useState<string>('');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [imageMap, setImageMap] = useState<L.Map | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  // Re-map string URL to expected object if needed, or update context to handle object
  const image = useMemo(() => {
    if (!activeImage) return null;
    // We store base64 in context, but we need width/height for bounds.
    // However, CRS.Simple bounds can just be large enough or relative.
    // Let's assume we store the object stringified or just the url.
    // To keep it simple, let's keep the image object in context as a string if we only care about URL,
    // but the original code had width/height.
    try {
      return JSON.parse(activeImage) as { url: string; width: number; height: number };
    } catch {
      return null;
    }
  }, [activeImage]);

  const setImage = (img: { url: string; width: number; height: number } | null) => {
    setActiveImage(img ? JSON.stringify(img) : null);
  };

  useEffect(() => {
    setSelectedUnit(preferredUnitId);
  }, [preferredUnitId]);

  const [showGuide, setShowGuide] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowGuide(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (uploadedMaps.length >= 3) {
      setNotification({
        message: 'Map gallery limit reached! (Max 3 maps). Please delete a map below before uploading a new one.',
        type: 'error'
      });
      return;
    }
    const file = acceptedFiles[0];
    const mapName = file.name || `Map ${new Date().toLocaleDateString()}`;
    try {
      // 1. Optimize the image to stay below 1MB and look excellent
      const optimized = await resizeAndCompressImage(file);
      
      // 2. Add to uploaded maps gallery
      await addUploadedMap({
        name: mapName,
        url: optimized.url,
        width: optimized.width,
        height: optimized.height
      });
      
      // 3. Set as currently active map
      setImage({
        url: optimized.url,
        width: optimized.width,
        height: optimized.height
      });
      setPoints([]);
      setCalibrationPoints([]);
      setIsCalibrating(false);
      setNotification({
        message: 'Map uploaded successfully and optimized for readability!',
        type: 'success'
      });
    } catch (err) {
      console.error("Failed to upload/optimize map:", err);
      setNotification({
        message: 'Failed to process the map image. Please try another file.',
        type: 'error'
      });
    }
  }, [addUploadedMap, uploadedMaps.length, setNotification]);

  const handleSelectMap = (map: UploadedMap) => {
    setImage({
      url: map.url,
      width: map.width,
      height: map.height
    });
    setPoints([]);
    setCalibrationPoints([]);
    setIsCalibrating(false);
  };

  const handleDeleteMap = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // prevent selecting the map
    await deleteUploadedMap(id);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: { 'image/*': [] } as any,
    noClick: !!image
  } as any);

  const handleMapClick = useCallback((latlng: L.LatLng) => {
    if (isCalibrating) {
      if (calibrationPoints.length < 2) {
        setCalibrationPoints(prev => [...prev, latlng]);
      }
      return;
    }
    setPoints(prev => [...prev, latlng]);
  }, [isCalibrating, calibrationPoints.length]);

  const handleApplyCalibration = () => {
    if (calibrationPoints.length === 2 && calibrationLength) {
      const p1 = calibrationPoints[0];
      const p2 = calibrationPoints[1];
      const dx = p2.lng - p1.lng;
      const dy = p2.lat - p1.lat;
      const pxDist = Math.sqrt(dx * dx + dy * dy);
      const feet = parseFloat(calibrationLength);
      if (feet > 0) {
        setPixelsPerFoot(pxDist / feet);
        setCalibrationPoints([]);
        setIsCalibrating(false);
      }
    }
  };

  const handleUndo = () => {
    const next = points.slice(0, -1);
    setPoints(next);
  };
  const handleClear = () => setPoints([]);

  // Calculate area for current points
  const currentAreaPx = useMemo(() => {
    if (points.length < 3) return 0;
    const transformedPoints = points.map(p => ({ x: p.lng, y: p.lat }));
    return calculateArea(transformedPoints);
  }, [points]);

  const currentAreaSqFt = currentAreaPx / (pixelsPerFoot * pixelsPerFoot);

  // Existing layers in SqFt
  const layerData = useMemo(() => {
    const sqftUnit = allUnits.find(u => u.id === 'sqft')!;
    const targetUnit = allUnits.find(u => u.id === selectedUnit) || allUnits[0];
    
    return layers.map(layer => {
      const pxArea = calculateArea(layer.points.map((p: any) => ({ x: p.lng, y: p.lat })));
      const sqFt = pxArea / (pixelsPerFoot * pixelsPerFoot);
      const displayArea = sqFt * (sqftUnit.factor / targetUnit.factor);
      return { ...layer, area: displayArea };
    });
  }, [layers, pixelsPerFoot, selectedUnit, allUnits]);

  const layersTotalSqFt = useMemo(() => {
    return layers.reduce((acc, layer) => {
      const pxArea = calculateArea(layer.points.map((p: any) => ({ x: p.lng, y: p.lat })));
      return acc + (pxArea / (pixelsPerFoot * pixelsPerFoot));
    }, 0);
  }, [layers, pixelsPerFoot]);

  const totalAreaSqFt = currentAreaSqFt + layersTotalSqFt;

  const perimeterInFt = useMemo(() => {
    if (points.length < 2) return 0;
    const transformedPoints = points.map(p => ({ x: p.lng, y: p.lat }));
    const pxPerim = calculatePerimeter(transformedPoints, points.length > 2);
    return pxPerim / pixelsPerFoot;
  }, [points, pixelsPerFoot]);

    const unit = allUnits.find(u => u.id === selectedUnit) || allUnits[0];
    const sqftUnit = allUnits.find(u => u.id === 'sqft')!;
    
    // Convert from SqFt to targeting unit
    const displayArea = totalAreaSqFt * (sqftUnit.factor / unit.factor);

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
      setShowLayers(true); // Show layers panel when a new layer is added
    };

    const handleDeleteLayer = (id: string) => {
      setLayers(layers.filter(l => l.id !== id));
    };

    const handleSave = async () => {
      // Create a final list of layers including current active points if any
      let finalLayers = [...layers];
      const sqftUnit = allUnits.find(u => u.id === 'sqft')!;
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
        const pxArea = calculateArea(l.points.map((p: any) => ({ x: p.lng, y: p.lat })));
        const sqFt = pxArea / (pixelsPerFoot * pixelsPerFoot);
        const displayArea = sqFt * (sqftUnit.factor / targetUnit.factor);
        return {
          id: l.id,
          name: l.name,
          points: l.points.map(p => ({ lat: p.lat, lng: p.lng })),
          area: displayArea
        };
      });

      const savePayload: any = {
        title: `Image Measurement ${new Date().toLocaleDateString()}`,
        points: finalLayers[0].points.map(p => ({ lat: p.lat, lng: p.lng })), // Representative points
        layers: savedLayers,
        area: displayArea,
        perimeter: perimeterInFt,
        unit: selectedUnit || preferredUnitId || 'shotok',
        perimeterUnit: 'ft',
        mode: 'image',
        pixelsPerFoot: pixelsPerFoot
      };

      if (image) {
        savePayload.imageUrl = image.url;
        savePayload.imageWidth = image.width;
        savePayload.imageHeight = image.height;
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

    const bounds: L.LatLngBoundsExpression = image 
        ? [[0, 0], [image.height, image.width]]
        : [[0, 0], [1000, 1000]];

    return (
        <div ref={workspaceRef} className="relative w-full h-full bg-slate-50 flex flex-col items-center justify-center overflow-hidden">
        {!image ? (
          <div className="w-full max-w-4xl mx-auto px-4 py-8 overflow-y-auto max-h-full flex flex-col gap-8">
            <div className="text-center">
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">Image & Map Workspace</h2>
              <p className="text-slate-500 text-xs mt-1">Upload blueprint plans, drone maps, or layout maps to calculate surface areas in real scale.</p>
            </div>
            
            <div 
              {...getRootProps()} 
              className={cn(
                "w-full p-8 border-2 border-dashed rounded-3xl transition-all cursor-pointer flex flex-col items-center gap-4 bg-white border-slate-200",
                uploadedMaps.length >= 3
                  ? "border-amber-200 bg-amber-50/20 cursor-not-allowed opacity-80"
                  : isDragActive ? "border-indigo-500 bg-indigo-50/50" : "hover:border-indigo-400 hover:shadow-md"
              )}
            >
              <input {...getInputProps()} disabled={uploadedMaps.length >= 3} />
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center",
                uploadedMaps.length >= 3 ? "bg-amber-100 text-amber-600" : "bg-indigo-50 text-indigo-600"
              )}>
                <Upload className="w-6 h-6" />
              </div>
              <div className="text-center">
                <h3 className="text-sm font-bold text-slate-800">
                  {uploadedMaps.length >= 3 
                    ? "Map Upload Limit Reached (3/3)" 
                    : "Upload a new map image"
                  }
                </h3>
                <p className="text-slate-400 text-[10px] mt-1 text-center font-medium">
                  {uploadedMaps.length >= 3 
                    ? "Please delete a map below before uploading a new one" 
                    : "Drag & drop or click to browse files (JPEG, PNG, SVG) • Max 3 maps allowed"
                  }
                </p>
              </div>
            </div>

            {/* Gallery Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1.5 h-3.5 bg-indigo-600 rounded-full"></span>
                  My Map Gallery
                </h3>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full",
                  uploadedMaps.length >= 3 
                    ? "text-rose-600 bg-rose-50" 
                    : "text-indigo-600 bg-indigo-50"
                )}>
                  {uploadedMaps.length}/3 uploaded
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {[...uploadedMaps, ...DEFAULT_MAPS].map((map) => (
                  <div 
                    key={map.id} 
                    onClick={() => handleSelectMap(map)}
                    className="group relative bg-white border border-slate-200/60 rounded-3xl overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-400 transition-all cursor-pointer flex flex-col animate-in fade-in zoom-in-95 duration-300"
                  >
                    {/* Image Thumbnail */}
                    <div className="relative aspect-video w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                      <img 
                        src={map.url} 
                        alt={map.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      {map.isDefault && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-indigo-600/90 backdrop-blur-sm text-white text-[9px] font-black uppercase tracking-wider rounded-full shadow-sm">
                          Default
                        </span>
                      )}
                    </div>

                    {/* Content panel */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <p className="text-xs font-black text-slate-800 truncate" title={map.name}>
                          {map.name}
                        </p>
                        <div className="flex gap-2 items-center text-[10px] text-slate-400 font-bold mt-1">
                          <span>{map.width} × {map.height} px</span>
                          {!map.isDefault && (
                            <>
                              <span>•</span>
                              <span>{new Date(map.timestamp).toLocaleDateString()}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-50">
                        <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                          Open Map →
                        </span>
                        {!map.isDefault && (
                          <button 
                            onClick={(e) => handleDeleteMap(e, map.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            title="Delete Map"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
            <div className="w-full h-full relative group">
            <MeasurementControls 
                area={displayArea}
                perimeter={perimeterInFt}
                onUndo={handleUndo}
                onClear={handleClear}
                selectedUnit={selectedUnit}
                onUnitChange={setSelectedUnit}
                isDrawing={isDrawing}
                onToggleButton={() => setIsDrawing(!isDrawing)}
                onCalibrate={() => {
                setIsCalibrating(!isCalibrating);
                setIsDrawing(false);
                setCalibrationPoints([]);
                }}
                isCalibrating={isCalibrating}
                onSave={handleSave}
                canSave={points.length >= 3 || layers.length > 0}
                onAddLayer={handleAddLayer}
                onToggleLayers={() => setShowLayers(!showLayers)}
                layerCount={layers.length}
            />

          {showLayers && (
            <LayerPanel 
              layers={layerData}
              activeArea={points.length >= 3 ? currentAreaSqFt * (allUnits.find(u => u.id === 'sqft')!.factor / (allUnits.find(u => u.id === selectedUnit) || allUnits[0]).factor) : 0}
              onDelete={handleDeleteLayer}
              onClose={() => setShowLayers(false)}
              unitSymbol={unit.symbol}
              selectedLayerId={selectedLayerId}
              onSelectLayer={setSelectedLayerId}
            />
          )}

          {/* Scale Calibration Overlay */}
          {isCalibrating && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[7000] animate-in fade-in slide-in-from-top-2 w-[90vw] max-w-sm">
              <div className="bg-white/95 backdrop-blur-md px-4 py-3 rounded-xl shadow-2xl border border-amber-200/50 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider">
                  <Ruler className="w-3.5 h-3.5" />
                  Scale Calibration
                </div>
                
                {calibrationPoints.length < 2 ? (
                  <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                    Draw a line of known length on the image to set the scale.
                    <br />
                    <span className="text-amber-600">Points remaining: {2 - calibrationPoints.length}</span>
                  </p>
                ) : (
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1">
                      <label className="block text-[8px] uppercase font-black text-slate-400 mb-0.5">Real Length (ft)</label>
                      <input 
                        type="number"
                        placeholder="e.g. 50"
                        value={calibrationLength}
                        onChange={(e) => setCalibrationLength(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-100 rounded-lg px-2 py-1.5 text-xs font-bold text-indigo-600 outline-none focus:ring-2 ring-indigo-500/20"
                        autoFocus
                      />
                    </div>
                    <button 
                      onClick={handleApplyCalibration}
                      disabled={!calibrationLength}
                      className="mt-4 px-3 py-1.5 bg-amber-500 text-white text-[10px] font-bold rounded-lg hover:bg-amber-600 transition-all disabled:opacity-50"
                    >
                      Apply
                    </button>
                  </div>
                )}
                
                <button 
                  onClick={() => setIsCalibrating(false)}
                  className="text-[10px] text-slate-400 hover:text-slate-600 transition-colors mt-1"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <MapContainer 
            crs={L.CRS.Simple}
            bounds={bounds}
            className="w-full h-full bg-slate-100"
            attributionControl={false}
            zoomControl={false}
            minZoom={-5}
            maxZoom={5}
            zoomSnap={0.25}
            zoomDelta={0.5}
            wheelPxPerZoomLevel={80}
            scrollWheelZoom={true}
            doubleClickZoom={false}
          >
            <ImageMapInstance onMapReady={setImageMap} />
            <ImageOverlay url={image.url} bounds={bounds} />
            <ImageMapEvents onMapClick={handleMapClick} enabled={isDrawing || isCalibrating} />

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
                        color: isSelected ? '#4f46e5' : '#6366f1', 
                        fillColor: isSelected ? '#4f46e5' : '#6366f1', 
                        fillOpacity: isSelected ? 0.3 : 0.15,
                        weight: isSelected ? 2 : 1,
                        dashArray: isSelected ? undefined : '4, 4'
                    }} 
                  />
                  {isSelected && layer.points.map((p1: any, i: number) => {
                    const p2 = layer.points[(i + 1) % layer.points.length];
                    const dx = p2.lng - p1.lng;
                    const dy = p2.lat - p1.lat;
                    const distPx = Math.sqrt(dx * dx + dy * dy);
                    const distFt = distPx / pixelsPerFoot;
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
                            ${distFt.toLocaleString(undefined, { maximumFractionDigits: 1 })} ft
                          </div>`
                        })}
                      />
                    );
                  })}
                </React.Fragment>
              );
            })}

            {/* Calibration Reference Line */}
            {calibrationPoints.length > 0 && (
              <>
                <Polyline 
                  positions={calibrationPoints} 
                  pathOptions={{ color: '#f59e0b', weight: 2, dashArray: '5, 10' }} 
                />
                {calibrationPoints.map((p, i) => (
                  <CircleMarker 
                    key={`cal-${i}`}
                    center={p}
                    radius={5}
                    pathOptions={{ color: '#f59e0b', fillColor: 'white', fillOpacity: 1, weight: 2 }}
                  />
                ))}
              </>
            )}

            {points.length > 2 && (
              <Polygon 
                positions={points} 
                pathOptions={{ color: '#4f46e5', weight: 1.5, fillOpacity: 0.3 }} 
              />
            )}

            {points.length === 2 && (
              <Polyline positions={points} pathOptions={{ color: '#4f46e5', weight: 1.5 }} />
            )}

            {points.map((p, i) => (
              <Marker 
                key={i} 
                position={p} 
                icon={DefaultIcon}
                draggable={true}
                eventHandlers={{
                  dragend: (e) => {
                    const position = e.target.getLatLng();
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
              if (points.length === 2 && i === 1) return null;
              
              const dx = p2.lng - p1.lng;
              const dy = p2.lat - p1.lat;
              const distPx = Math.sqrt(dx * dx + dy * dy);
              const distFt = distPx / pixelsPerFoot;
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
                      ${distFt.toLocaleString(undefined, { maximumFractionDigits: 1 })} ft
                    </div>`
                  })}
                />
              );
            })}
          </MapContainer>

          {/* Floating Actions */}
          <div className="absolute bottom-24 md:bottom-8 right-4 md:right-8 flex flex-col gap-2.5 z-[6000] scale-90 md:scale-100">
             <button 
              onClick={() => imageMap?.zoomIn(0.5)}
              className="p-3 bg-white text-slate-700 rounded-full shadow-lg border border-slate-100 hover:bg-slate-50 hover:text-indigo-600 transition-all"
              title="Zoom in"
            >
              <ZoomIn className="w-5 h-5 md:w-5 md:h-5" />
            </button>
            <button 
              onClick={() => imageMap?.zoomOut(0.5)}
              className="p-3 bg-white text-slate-700 rounded-full shadow-lg border border-slate-100 hover:bg-slate-50 hover:text-indigo-600 transition-all"
              title="Zoom out"
            >
              <ZoomOut className="w-5 h-5 md:w-5 md:h-5" />
            </button>
            <button 
              onClick={() => imageMap?.fitBounds(bounds)}
              className="p-3 bg-white text-slate-700 rounded-full shadow-lg border border-slate-100 hover:bg-slate-50 hover:text-indigo-600 transition-all"
              title="Fit map to screen"
            >
              <Maximize2 className="w-5 h-5 md:w-5 md:h-5" />
            </button>
             <button 
              onClick={() => setImage(null)}
              className="p-3 bg-white text-red-500 rounded-full shadow-lg border border-slate-100 hover:bg-red-50 transition-all mt-1"
              title="Close map"
            >
              <X className="w-5 h-5 md:w-6 md:h-6" />
            </button>
          </div>

          <div className={cn(
            "absolute bottom-24 md:bottom-8 left-4 md:left-8 p-4 bg-white/80 backdrop-blur rounded-2xl border border-white/20 text-[10px] text-slate-500 max-w-[calc(100%-100px)] sm:max-w-xs transition-all duration-1000 z-[6000]",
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
            Upload an image, enable the "Mark" tool (plus icon), and click to define your area. Click and drag markers to adjust pins.
          </div>
        </div>
      )}
    </div>
  );
}

