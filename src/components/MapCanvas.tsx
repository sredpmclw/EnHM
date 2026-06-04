import React, { useState, useMemo } from "react";
import { 
  CLW_CENTRAL_COORDINATES, 
  CLW_ZONES, 
  getHaversineDistanceInKM, 
  Complaint, 
  MaintenanceCategory 
} from "../types";
import { MapPin, ShieldAlert, Compass, Navigation, Info, Activity } from "lucide-react";

interface MapCanvasProps {
  complaints: Complaint[];
  selectedComplaintId?: string | null;
  onSelectComplaint?: (id: string) => void;
  simulateLocation: { lat: number; lng: number };
  onUpdateSimulatedLocation: (lat: number, lng: number) => void;
}

export default function MapCanvas({
  complaints,
  selectedComplaintId,
  onSelectComplaint,
  simulateLocation,
  onUpdateSimulatedLocation
}: MapCanvasProps) {
  const [mapMode, setMapMode] = useState<'standard' | 'satellite' | 'heatmap' | 'zones'>('standard');
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  // Haversine from center for simulated spot
  const centerDistance = useMemo(() => {
    return getHaversineDistanceInKM(
      CLW_CENTRAL_COORDINATES.latitude,
      CLW_CENTRAL_COORDINATES.longitude,
      simulateLocation.lat,
      simulateLocation.lng
    );
  }, [simulateLocation]);

  const isLocationValid = centerDistance <= CLW_CENTRAL_COORDINATES.radiusKM;

  // Let's mock a grid system representing 10km x 10km area around CLW (lat 23.81 to 23.90, lng 86.85 to 86.95)
  const mapExtent = {
    minLat: 23.8200,
    maxLat: 23.8900,
    minLng: 86.8600,
    maxLng: 86.9500,
  };

  const getPercentageCoords = (lat: number, lng: number) => {
    const latRange = mapExtent.maxLat - mapExtent.minLat;
    const lngRange = mapExtent.maxLng - mapExtent.minLng;
    
    // Y-axis: higher latitude is at top of map (0% from top or 100% depending on direction), let's map in 2D
    const x = ((lng - mapExtent.minLng) / lngRange) * 100;
    const y = (1 - (lat - mapExtent.minLat) / latRange) * 100;
    return { x, y };
  };

  const centralCoords = getPercentageCoords(CLW_CENTRAL_COORDINATES.latitude, CLW_CENTRAL_COORDINATES.longitude);
  const simulatedCoords = getPercentageCoords(simulateLocation.lat, simulateLocation.lng);

  // Handles clicking the GIS map to move simulated location
  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    
    const pctX = clickX / rect.width;
    const pctY = clickY / rect.height;

    // Convert back from percentages to lat/lng
    const latRange = mapExtent.maxLat - mapExtent.minLat;
    const lngRange = mapExtent.maxLng - mapExtent.minLng;

    const targetLng = mapExtent.minLng + pctX * lngRange;
    const targetLat = mapExtent.minLat + (1 - pctY) * latRange;

    onUpdateSimulatedLocation(
      parseFloat(targetLat.toFixed(6)),
      parseFloat(targetLng.toFixed(6))
    );
  };

  // Color mappings for complaints
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Submitted': return 'bg-yellow-500 fill-yellow-500 text-yellow-500';
      case 'Assigned': return 'bg-blue-500 fill-blue-500 text-blue- blue-500';
      case 'Under Review': return 'bg-purple-500 fill-purple-500 text-purple-500';
      case 'Action Taken': return 'bg-orange-500 fill-orange-500 text-orange-500';
      case 'Resolved': return 'bg-green-500 fill-green-500 text-green-500';
      case 'Closed by Admin': return 'bg-zinc-500 fill-zinc-500 text-zinc-500';
      default: return 'bg-zinc-400 fill-zinc-400 text-zinc-400';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Environment & Housekeeping': return 'text-emerald-500 border-emerald-500 bg-emerald-50';
      case 'Electrical Maintenance': return 'text-amber-500 border-amber-500 bg-amber-50';
      case 'Civil Maintenance': return 'text-cyan-500 border-cyan-500 bg-cyan-50';
      case 'Medical Maintenance': return 'text-rose-500 border-rose-500 bg-rose-50';
      case 'RPF SECURITY': return 'text-red-600 border-red-600 bg-red-50';
      default: return 'text-zinc-500 border-zinc-500 bg-zinc-50';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
      {/* Top Header Controls */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h3 className="font-display font-semibold text-lg flex items-center gap-2 text-sky-400">
            <Compass className="w-5 h-5 animate-pulse" /> CLW Geo-GIS Control Desk
          </h3>
          <p className="text-xs text-slate-400">Interactive live GIS and Geofence Simulator (Chittaranjan Campus)</p>
        </div>
        
        <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-lg text-xs self-stretch sm:self-auto justify-around">
          <button 
            onClick={() => setMapMode('standard')} 
            className={`px-3 py-1.5 rounded-md transition ${mapMode === 'standard' ? 'bg-sky-600 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            GIS Vector
          </button>
          <button 
            onClick={() => setMapMode('heatmap')} 
            className={`px-3 py-1.5 rounded-md transition ${mapMode === 'heatmap' ? 'bg-sky-600 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            Heatmap
          </button>
          <button 
            onClick={() => setMapMode('zones')} 
            className={`px-3 py-1.5 rounded-md transition ${mapMode === 'zones' ? 'bg-sky-600 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            Shop Boundaries
          </button>
        </div>
      </div>

      {/* Info Status Board */}
      <div className="grid grid-cols-2 md:grid-cols-4 bg-slate-950/80 border-b border-slate-800 p-3 text-xs gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 flex items-center gap-2">
          <Navigation className="w-4 h-4 text-emerald-400" />
          <div>
            <div className="font-medium text-slate-400">Jurisdiction Center</div>
            <div className="font-mono text-slate-200">23.8567° N, 86.9039° E</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 flex items-center gap-2">
          <Activity className="w-4 h-4 text-sky-400" />
          <div>
            <div className="font-medium text-slate-400">Lock Range boundary</div>
            <div className="font-mono text-slate-200">5.0 KM Geofence Ring</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 flex items-center gap-2 col-span-2">
          <div className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping mr-1"></div>
          <div>
            <div className="font-medium text-slate-400 flex items-center gap-2">
              <span>Simulated Spot Location</span>
              {isLocationValid ? (
                <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-500/30 text-[10px] font-bold">INSIDE LOCK</span>
              ) : (
                <span className="bg-rose-500/10 text-rose-400 px-1.5 py-0.2 rounded border border-rose-500/30 text-[10px] font-bold">OUTSIDE JURISDICTION</span>
              )}
            </div>
            <div className="font-mono text-slate-200 flex justify-between gap-4 mt-0.5">
              <span>{simulateLocation.lat.toFixed(5)}°, {simulateLocation.lng.toFixed(5)}°</span>
              <span className="text-sky-300 font-bold">({centerDistance.toFixed(2)} KM from Center)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Map Box Container */}
      <div className="flex-1 w-full bg-slate-950 clw-grid-pattern relative select-none overflow-hidden" style={{ minHeight: '380px' }}>
        
        {/* Helper Instructions Cover */}
        <div className="absolute top-2 left-2 bg-slate-900/95 border border-slate-800 p-2 rounded-lg text-[10px] max-w-[200px] pointer-events-none z-10 text-slate-300">
          <p className="font-bold text-sky-400 flex items-center gap-1 mb-1">
            <Info className="w-3.5 h-3.5" /> Simulation Tool
          </p>
          Click anywhere on this map to simulate walking there. Your smartphone's GPS coordinates will instantly update!
        </div>

        {/* Outer 5KM Limit geofence ring projection using CSS */}
        <div 
          className={`absolute rounded-full border-4 border-dashed pointer-events-none transition-all duration-500 ${isLocationValid ? 'border-sky-500/20 bg-sky-500/5' : 'border-rose-500/25 bg-rose-500/5'}`}
          style={{
            left: `${centralCoords.x}%`,
            top: `${centralCoords.y}%`,
            width: '320px',
            height: '320px',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="absolute inset-x-0 -bottom-5 text-center text-[9px] uppercase tracking-wider font-bold text-slate-500">
            5.0 KM GEO-FENCE RADIAL BOUNDARY
          </div>
        </div>

        {/* Click Capture Mask */}
        <div className="absolute inset-0 z-0 cursor-crosshair" onClick={handleMapClick}></div>

        {/* Draw Chittaranjan Central Landmark Node */}
        <div 
          className="absolute z-10 pointer-events-none"
          style={{ left: `${centralCoords.x}%`, top: `${centralCoords.y}%`, transform: 'translate(-50%, -50%)' }}
        >
          <div className="relative flex items-center justify-center">
            <span className="animate-ping absolute inline-flex h-6 w-6 rounded-full bg-sky-400 opacity-75"></span>
            <div className="h-4 w-4 rounded-full bg-sky-500 border-2 border-white flex items-center justify-center shadow-lg">
              <span className="text-[7px] text-white font-bold font-display">G</span>
            </div>
            <div className="absolute left-6 bg-slate-900/90 whitespace-nowrap border border-slate-700 px-1.5 py-0.5 rounded text-[9px] text-sky-300 font-bold">
              CLW Headquarters
            </div>
          </div>
        </div>

        {/* Heatmap overlay rendering if active */}
        {mapMode === 'heatmap' && (
          <div className="absolute inset-0 bg-slate-950/20 pointer-events-none mix-blend-color-dodge z-10">
            {complaints.map((c) => {
              const { x, y } = getPercentageCoords(c.latitude, c.longitude);
              return (
                <div 
                  key={`heat-${c.id}`}
                  className="absolute rounded-full bg-radial from-red-600 via-yellow-500 to-transparent opacity-70 filter blur-xl"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: '80px',
                    height: '80px',
                    transform: 'translate(-50%, -50%)',
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Labeled shop boundaries when in ShopBound mode */}
        {mapMode === 'zones' && (
          <div className="absolute inset-0 pointer-events-none z-10">
            {CLW_ZONES.map((zone, i) => {
              const { x, y } = getPercentageCoords(zone.lat, zone.lng);
              const isHovered = hoveredZone === zone.name;
              return (
                <div
                  key={`zone-${i}`}
                  className="absolute pointer-events-auto cursor-help"
                  style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
                  onMouseEnter={() => setHoveredZone(zone.name)}
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  <div 
                    className={`rounded-full border transition ${isHovered ? 'bg-sky-500/10 border-sky-400 scale-105' : 'bg-slate-800/20 border-slate-750'}`}
                    style={{
                      width: `${zone.radius * 200}px`,
                      height: `${zone.radius * 200}px`,
                    }}
                  />
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-slate-950/90 py-0.5 px-2 rounded-md border border-slate-700 whitespace-nowrap text-[9px] font-bold text-slate-300 shadow">
                    {zone.name}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Render Complaint pins markers */}
        {complaints.map((c) => {
          const { x, y } = getPercentageCoords(c.latitude, c.longitude);
          const isSelected = selectedComplaintId === c.id;

          return (
            <div 
              key={c.id} 
              className={`absolute transition-all duration-300 z-20 ${isSelected ? 'scale-125 z-30' : 'hover:scale-110'}`}
              style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -100%)' }}
            >
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  if (onSelectComplaint) onSelectComplaint(c.id);
                }}
                className="relative cursor-pointer flex flex-col items-center group"
              >
                {/* Active Indicator Wave block */}
                {c.severity === 'Emergency' && c.status !== 'Resolved' && (
                  <span className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-red-400 opacity-60"></span>
                )}
                
                <div className={`p-1.5 rounded-full shadow-lg border-2 border-slate-950 ${isSelected ? 'bg-red-500' : 'bg-slate-900 group-hover:bg-red-500'}`}>
                  <MapPin className={`w-4 h-4 text-white ${getStatusColor(c.status)}`} />
                </div>

                {/* Micro Tooltip */}
                <span className="absolute -top-7 scale-0 group-hover:scale-100 transition bg-slate-950 text-white font-mono text-[8px] py-0.5 px-1 rounded border border-slate-700 whitespace-nowrap">
                  {c.id}: {c.subcategory}
                </span>

                {/* Colored Pin Pointer footer */}
                <div className="w-1.5 h-1.5 bg-slate-950 transform rotate-45 -mt-1 shadow-md border-r border-b border-white/20"></div>
              </button>
            </div>
          );
        })}

        {/* Draw Simulated Location Pin */}
        <div 
          className="absolute z-40 transition-all duration-300"
          style={{ left: `${simulatedCoords.x}%`, top: `${simulatedCoords.y}%`, transform: 'translate(-50%, -100%)' }}
        >
          <div className="flex flex-col items-center">
            <div className={`p-1.5 rounded-lg border shadow-xl ${isLocationValid ? 'bg-emerald-500 border-emerald-400 glow-shadow-green' : 'bg-rose-600 border-rose-500 glow-shadow-red animate-bounce'}`}>
              <Compass className="w-5 h-5 text-white animate-spin-slow" style={{ animationDuration: '6s' }} />
            </div>
            
            <div className="bg-slate-950/95 border border-slate-800 text-[9px] px-1.5 py-0.5 mt-1 rounded whitespace-nowrap text-white font-bold flex flex-col items-center leading-none">
              <span className="text-[8px] font-mono opacity-80">COM-SIM LOCK</span>
              <span className={isLocationValid ? 'text-emerald-400' : 'text-rose-400'}>
                {isLocationValid ? 'OK (Inside 5KM)' : 'REJECT (Outside)'}
              </span>
            </div>
            
            <div className="w-2 h-2 bg-slate-900 transform rotate-45 -mt-1 border-r border-b border-white/15"></div>
          </div>
        </div>

      </div>

      {/* Map Legend Footer */}
      <div className="p-3 bg-slate-950 border-t border-slate-800 flex flex-wrap justify-between items-center text-[10px] text-slate-400 gap-2">
        <div className="flex items-center gap-1">
          <span className="font-bold text-slate-300 uppercase">Interactive HUD:</span>
          <span>Click on GIS background to travel. Target position locks geolocation automatically.</span>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
            <span>Lodge</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-blue-500"></div>
            <span>Assign</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-orange-500"></div>
            <span>Active</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-green-500"></div>
            <span>Resolve</span>
          </div>
        </div>
      </div>
    </div>
  );
}
