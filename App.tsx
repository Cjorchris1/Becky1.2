
import React, { useState, useEffect, useCallback } from 'react';
import Dashboard from './components/Dashboard';
import MissionPlanner from './components/MissionPlanner';
import AIAnalyst from './components/AIAnalyst';
import Settings from './components/Settings';
import Manual from './components/Manual';
import { ViewMode, FlightMode, Waypoint, MissionStatus, JoystickMapping, DeviceRole, ServerConfig, OrchestrationMode, TelemetryData } from './types';
import { NAVIGATION_ITEMS } from './constants';
import { 
  ChevronDown, 
  Gamepad2, 
  UserCircle, 
  ShieldCheck, 
  Drone, 
  Radio, 
  SignalHigh, 
  Link as LinkIcon, 
  Lock,
  Wifi,
  Power,
  ShieldAlert,
  AlertTriangle,
  X,
  Check
} from 'lucide-react';

const DEFAULT_JOYSTICK_MAPPING: JoystickMapping = {
  axes: { 0: 'ROLL', 1: 'PITCH', 2: 'YAW', 3: 'THROTTLE' },
  buttons: { 
    0: 'MODE_LOITER', 
    1: 'MODE_RTL', 
    2: 'SERVO_TOGGLE', 
    3: 'CAMERA_SHUTTER',
    4: 'MODE_AUTO',
    5: 'MODE_STABILIZE',
    6: 'VIDEO_RECORD',
    7: 'MODE_LAND',
    8: 'EMERGENCY_RTL'
  },
  throttleMode: 'STICKY',
  throttleSensitivity: 1.5
};

const FLIGHT_MODE_CONFIG: Record<FlightMode, { label: string; color: string; description: string }> = {
  [FlightMode.STABILIZE]: { label: 'STABILIZE', color: 'bg-purple-900/30 text-purple-400 border-purple-800/50', description: 'Manual control with self-leveling.' },
  [FlightMode.ALT_HOLD]: { label: 'ALT_HOLD', color: 'bg-blue-900/30 text-blue-400 border-blue-800/50', description: 'Manual control with altitude maintenance.' },
  [FlightMode.LOITER]: { label: 'LOITER', color: 'bg-emerald-900/30 text-emerald-400 border-emerald-800/50', description: 'GPS position and altitude hold.' },
  [FlightMode.AUTO]: { label: 'AUTO', color: 'bg-indigo-900/30 text-indigo-400 border-indigo-800/50', description: 'Executing autonomous mission.' },
  [FlightMode.GUIDED]: { label: 'GUIDED', color: 'bg-indigo-900/30 text-indigo-400 border-indigo-800/50', description: 'External navigation control (GCS).' },
  [FlightMode.RTL]: { label: 'RTL', color: 'bg-amber-900/30 text-amber-400 border-amber-800/50', description: 'Returning to launch coordinates.' },
  [FlightMode.LAND]: { label: 'LAND', color: 'bg-rose-900/30 text-rose-400 border-rose-800/50', description: 'Executing vertical landing.' },
  [FlightMode.CIRCLE]: { label: 'CIRCLE', color: 'bg-teal-900/30 text-teal-400 border-teal-800/50', description: 'Orbiting current point.' },
};

const MOCK_DEVICES = [
  { id: 'DRONE-ALPHA-5G', status: 'Available', signal: 98, type: 'UAV' },
  { id: 'AGRI-BOT-7', status: 'In Use', signal: 45, type: 'UGV' },
];

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [currentFlightMode, setCurrentFlightMode] = useState<FlightMode>(FlightMode.LOITER);
  const [isModeSelectorOpen, setIsModeSelectorOpen] = useState(false);
  const [isDeviceListOpen, setIsDeviceListOpen] = useState(false);
  const [isFPVMode, setIsFPVMode] = useState(false);
  const [isArmed, setIsArmed] = useState(false);
  const [showArmConfirm, setShowArmConfirm] = useState(false);
  const [showDisarmConfirm, setShowDisarmConfirm] = useState(false);
  
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    altitude: 45.2,
    groundSpeed: 12.5,
    airSpeed: 14.1,
    throttle: 0,
    battery: 88,
    hdop: 0.8,
    satellites: 14,
    pitch: 2.5,
    roll: -1.2,
    yaw: 45,
    currentLat: 37.7749,
    currentLng: -122.4194,
    cameraTilt: 0,
    cameraZoom: 1.0,
    mavlinkHeartbeat: true,
    isArmed: false,
    failsafeActive: false,
    emergencyTriggered: false,
    flightMode: FlightMode.LOITER,
    onboardDevice: {
      id: 'BCKY-OB-01',
      name: 'Pixel 8 (Onboard)',
      battery: 72,
      temperature: 38,
      cameraActive: true,
      flashlight: false,
      network: { type: '5G', latency: 32, signalStrength: -85, packetLoss: 0.1 }
    },
    gcsDevice: {
      id: 'BCKY-GCS-01',
      name: 'S24 Ultra (GCS)',
      battery: 95,
      temperature: 32,
      cameraActive: false,
      flashlight: false,
      network: { type: '5G', latency: 28, signalStrength: -78, packetLoss: 0.05 }
    },
    fpvControlActive: false,
    activeMission: null,
    missionStatus: MissionStatus.IDLE
  });

  const [config, setConfig] = useState<ServerConfig>(() => {
    const saved = localStorage.getItem('becky_server_config');
    return saved ? JSON.parse(saved) : {
      serverUrl: 'cloud.andruav.com',
      accessCode: 'BECKY-SECURE-2025',
      groupId: 'ALPHA-FLIGHT-01',
      isLocal: false,
      port: '8181',
      orchestration: OrchestrationMode.GOOGLE_CLOUD_SIGNALING,
      role: DeviceRole.UNSET
    };
  });

  const [joystickMapping, setJoystickMapping] = useState<JoystickMapping>(() => {
    const saved = localStorage.getItem('becky_joystick_mapping');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_JOYSTICK_MAPPING,
        ...parsed,
        axes: { ...DEFAULT_JOYSTICK_MAPPING.axes, ...parsed.axes },
        buttons: { ...DEFAULT_JOYSTICK_MAPPING.buttons, ...parsed.buttons }
      };
    }
    return DEFAULT_JOYSTICK_MAPPING;
  });

  const [activeMission, setActiveMission] = useState<Waypoint[] | null>(null);
  const [missionStatus, setMissionStatus] = useState<MissionStatus>(MissionStatus.IDLE);
  const [connectedOnboardId, setConnectedOnboardId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('becky_server_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('becky_joystick_mapping', JSON.stringify(joystickMapping));
  }, [joystickMapping]);

  // Handle Safety Protocol: Connection Loss Simulation
  useEffect(() => {
    if (connectedOnboardId && isArmed) {
      const failsafeTimer = setInterval(() => {
        // Randomly simulate connection quality drops
        const signalStrength = telemetry.onboardDevice.network.signalStrength;
        if (signalStrength < -110 || Math.random() < 0.005) {
          triggerFailsafe();
        }
      }, 5000);
      return () => clearInterval(failsafeTimer);
    }
  }, [connectedOnboardId, isArmed, telemetry.onboardDevice.network.signalStrength]);

  const triggerFailsafe = useCallback(() => {
    if (telemetry.failsafeActive) return;
    setTelemetry(prev => ({ ...prev, failsafeActive: true }));
    setCurrentFlightMode(FlightMode.RTL);
    console.warn("[SAFETY] GCS FAILSAFE TRIGGERED. COMMANDING MAV_MODE_RTL.");
  }, [telemetry.failsafeActive]);

  const handleEmergencyRTL = () => {
    const confirm = window.confirm("!!! EMERGENCY !!! Trigger immediate Return to Launch (RTL)?");
    if (confirm) {
      setTelemetry(prev => ({ ...prev, emergencyTriggered: true }));
      setCurrentFlightMode(FlightMode.RTL);
      console.warn("[SAFETY] MANUAL EMERGENCY RTL INITIATED.");
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTelemetry(prev => {
        let nextLat = prev.currentLat;
        let nextLng = prev.currentLng;
        let nextAlt = prev.altitude;
        
        // If in RTL, move towards "home" (mocked as original 37.7749, -122.4194)
        if (currentFlightMode === FlightMode.RTL) {
          const homeLat = 37.7749;
          const homeLng = -122.4194;
          nextLat += (homeLat - nextLat) * 0.1;
          nextLng += (homeLng - nextLng) * 0.1;
          nextAlt += (100 - nextAlt) * 0.1; // Safe RTL altitude
        } else {
          nextLat += (Math.random() * 0.0001 - 0.00005);
          nextLng += (Math.random() * 0.0001 - 0.00005);
        }

        return {
          ...prev,
          currentLat: nextLat,
          currentLng: nextLng,
          altitude: nextAlt,
          yaw: (prev.yaw + (Math.random() * 2 - 1) + 360) % 360,
          isArmed: isArmed
        };
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [isArmed, currentFlightMode]);

  const handleConnect = (id: string) => {
    setConnectedOnboardId(id);
    setIsDeviceListOpen(false);
    setCurrentView(ViewMode.DASHBOARD);
  };

  const handleArmToggle = () => {
    if (isArmed) {
      setShowDisarmConfirm(true);
    } else {
      setShowArmConfirm(true);
    }
  };

  const executeArm = () => {
    setIsArmed(true);
    setShowArmConfirm(false);
    console.debug("[SYSTEM] Motors Armed.");
  };

  const executeDisarm = () => {
    setIsArmed(false);
    setShowDisarmConfirm(false);
    console.debug("[SYSTEM] Motors Disarmed.");
  };

  const renderView = () => {
    const sharedDashboardProps = {
      isFPVMode,
      activeMission,
      missionStatus,
      onMissionAction: (action: 'EXECUTE' | 'DELETE') => action === 'EXECUTE' ? setMissionStatus(MissionStatus.RUNNING) : setMissionStatus(MissionStatus.IDLE),
      joystickMapping,
      onModeChange: setCurrentFlightMode,
      isArmed,
      telemetry,
      onEmergencyRTL: handleEmergencyRTL
    };

    switch (currentView) {
      case ViewMode.DASHBOARD:
        return <Dashboard {...sharedDashboardProps} />;
      case ViewMode.MISSION_PLANNER:
        return (
          <MissionPlanner 
            telemetry={telemetry}
            onUploadMission={(wp) => { 
              setActiveMission(wp); 
              setMissionStatus(MissionStatus.UPLOADED); 
              setCurrentView(ViewMode.DASHBOARD); 
            }} 
          />
        );
      case ViewMode.AI_ANALYST:
        return <AIAnalyst />;
      case ViewMode.SETTINGS:
        return (
          <Settings 
            config={config} 
            onConfigChange={setConfig} 
            joystickMapping={joystickMapping} 
            onMappingChange={setJoystickMapping}
            onOpenManual={() => setCurrentView(ViewMode.MANUAL)}
          />
        );
      case ViewMode.MANUAL:
        return <Manual onClose={() => setCurrentView(ViewMode.SETTINGS)} />;
      default:
        return <Dashboard {...sharedDashboardProps} />;
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0a0a0a] text-zinc-200 overflow-hidden font-sans">
      <header className="h-20 border-b border-zinc-800/50 flex items-center justify-between px-6 bg-zinc-900/40 backdrop-blur-xl z-30 shrink-0">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-900/20">
              <Drone className="text-white" size={20} />
            </div>
            <h1 className="text-xl font-black tracking-tighter text-white italic">BECKY</h1>
          </div>

          <nav className="flex items-center gap-1">
            {NAVIGATION_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id as ViewMode)}
                className={`flex items-center gap-2.5 px-4 py-2 rounded-xl transition-all group ${
                  currentView === item.id 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
                }`}
              >
                <span className={`${currentView === item.id ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-300'}`}>
                  {React.cloneElement(item.icon as React.ReactElement<any>, { size: 18 })}
                </span>
                <span className="font-bold text-[11px] uppercase tracking-wider">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="h-8 w-px bg-zinc-800" />

          <div className="flex items-center gap-6">
             <div className="flex flex-col">
                <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-0.5">Active_Unit</span>
                <div className="relative">
                  <button 
                    onClick={() => setIsDeviceListOpen(!isDeviceListOpen)}
                    className="flex items-center gap-2 text-xs text-indigo-400 font-mono font-bold hover:text-indigo-300 transition-colors"
                  >
                    {config.role === DeviceRole.ONBOARD ? config.identity?.name : (connectedOnboardId || 'DISCONNECTED')}
                    <ChevronDown size={14} className={`transition-transform duration-200 ${isDeviceListOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isDeviceListOpen && config.role === DeviceRole.GROUND_CONTROL && (
                    <div className="absolute top-full left-0 mt-3 w-64 bg-zinc-900 border border-zinc-800 rounded-[24px] shadow-2xl z-50 p-2">
                       <div className="px-3 py-2 flex items-center justify-between border-b border-zinc-800 mb-2">
                          <h3 className="text-[9px] font-black text-zinc-500 uppercase">Nearby Units</h3>
                          <Radio size={12} className="text-indigo-500 animate-pulse" />
                       </div>
                       {MOCK_DEVICES.map(device => (
                        <button
                          key={device.id}
                          onClick={() => handleConnect(device.id)}
                          disabled={device.status === 'In Use'}
                          className={`w-full flex items-center justify-between p-3 rounded-xl transition-all hover:bg-zinc-800 group ${
                            connectedOnboardId === device.id ? 'bg-indigo-600/10 border border-indigo-500/30' : ''
                          }`}
                        >
                          <div className="flex flex-col items-start">
                            <span className="text-[10px] font-black text-white">{device.id}</span>
                            <span className="text-[8px] text-zinc-500 uppercase">{device.status}</span>
                          </div>
                          <SignalHigh size={14} className={device.signal > 70 ? 'text-emerald-500' : 'text-amber-500'} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
             </div>
             
             <div className="h-8 w-px bg-zinc-800" />
             
             <div className="relative">
                <div className="flex flex-col">
                  <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-0.5">Flight_Logic</span>
                  <button 
                    onClick={() => setIsModeSelectorOpen(!isModeSelectorOpen)}
                    className={`flex items-center gap-2 px-3 py-1 rounded-lg border text-[10px] font-black transition-all hover:brightness-125 ${telemetry.failsafeActive ? 'bg-red-900/30 text-red-400 border-red-800/50' : FLIGHT_MODE_CONFIG[currentFlightMode].color}`}
                  >
                    {telemetry.failsafeActive ? 'FAILSAFE_RTL' : FLIGHT_MODE_CONFIG[currentFlightMode].label}
                    <ChevronDown size={12} className={`transition-transform duration-200 ${isModeSelectorOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {isModeSelectorOpen && !telemetry.failsafeActive && (
                  <div className="absolute top-full left-0 mt-3 w-64 bg-zinc-900 border border-zinc-800 rounded-[24px] shadow-2xl z-50 p-2">
                    {Object.entries(FLIGHT_MODE_CONFIG).map(([mode, cfg]) => (
                      <button
                        key={mode}
                        onClick={() => { setCurrentFlightMode(mode as FlightMode); setIsModeSelectorOpen(false); }}
                        className="w-full text-left p-3 rounded-xl hover:bg-zinc-800 flex flex-col gap-0.5"
                      >
                        <span className="text-[10px] font-black text-white uppercase">{cfg.label}</span>
                        <span className="text-[9px] text-zinc-500">{cfg.description}</span>
                      </button>
                    ))}
                  </div>
                )}
             </div>

             <div className="h-8 w-px bg-zinc-800" />

             <div className="flex flex-col">
               <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-0.5">Joystick</span>
               <button 
                onClick={() => setIsFPVMode(!isFPVMode)}
                className={`flex items-center gap-2 px-3 py-1 rounded-lg border text-[10px] font-black transition-all ${isFPVMode ? 'bg-amber-600/20 text-amber-500 border-amber-600/50' : 'bg-zinc-800/50 text-zinc-500 border-zinc-700/50'}`}
               >
                 <Gamepad2 size={12} /> {isFPVMode ? 'ON' : 'OFF'}
               </button>
             </div>
          </div>
        </div>

        <div className="flex items-center gap-5">
           {telemetry.failsafeActive && (
             <div className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-red-600 border border-red-400 animate-pulse text-white shadow-lg">
                <AlertTriangle size={14} />
                <span className="text-[9px] font-black uppercase">Failsafe Triggered</span>
             </div>
           )}

           <div className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-zinc-800/50 border border-zinc-700/50">
              <ShieldCheck size={14} className="text-emerald-500" />
              <div className="flex flex-col">
                <span className="text-[8px] text-zinc-500 font-black uppercase">Secure_Tunnel</span>
                <span className="text-[9px] font-bold text-zinc-400">P2P_ACTIVE</span>
              </div>
           </div>
           
           <div className="flex flex-col items-center">
             <button 
               onClick={handleArmToggle}
               className={`relative px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 flex items-center gap-2 border ${
                 isArmed 
                   ? 'bg-red-600 border-red-500 text-white hover:bg-red-700 shadow-red-900/30' 
                   : 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-700 shadow-emerald-900/30'
               }`}
             >
               {isArmed ? <ShieldAlert size={14} className="animate-pulse" /> : <Power size={14} />}
               {isArmed ? 'DISARM' : 'ARM SYSTEM'}
             </button>
             {isArmed && <span className="text-[8px] font-black text-red-500 mt-1 uppercase animate-pulse">Motors Live</span>}
           </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        {renderView()}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[140px] -z-10 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[140px] -z-10 pointer-events-none" />
      </main>

      {/* Confirmation Modals */}
      {(showArmConfirm || showDisarmConfirm) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-6 animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-[40px] p-8 shadow-2xl space-y-6">
            <div className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center ${showArmConfirm ? 'bg-emerald-600/20 text-emerald-400' : 'bg-red-600/20 text-red-400'}`}>
               <ShieldAlert size={32} />
            </div>
            
            <div className="text-center space-y-2">
               <h2 className="text-xl font-black text-white uppercase tracking-tighter italic">
                 {showArmConfirm ? 'Confirm Arming' : 'Confirm Disarming'}
               </h2>
               <p className="text-zinc-500 text-xs leading-relaxed">
                 {showArmConfirm 
                    ? "SECURITY ALERT: Arming will enable motor power and high-voltage systems. Ensure all personnel are clear of propellers and area is secure." 
                    : "CAUTION: Disarming mid-flight will lead to immediate loss of propulsion and uncontrolled descent. Only perform if drone is landed or in extreme emergency."}
               </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <button 
                onClick={() => { setShowArmConfirm(false); setShowDisarmConfirm(false); }}
                className="py-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
               >
                 <div className="flex items-center justify-center gap-2">
                    <X size={14} /> Cancel
                 </div>
               </button>
               <button 
                onClick={showArmConfirm ? executeArm : executeDisarm}
                className={`py-4 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg ${showArmConfirm ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20' : 'bg-red-600 hover:bg-red-500 shadow-red-900/20'}`}
               >
                 <div className="flex items-center justify-center gap-2">
                    <Check size={14} /> {showArmConfirm ? 'Execute Arm' : 'Execute Disarm'}
                 </div>
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
