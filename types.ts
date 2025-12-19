
export enum ViewMode {
  DASHBOARD = 'DASHBOARD',
  MISSION_PLANNER = 'MISSION_PLANNER',
  AI_ANALYST = 'AI_ANALYST',
  SETTINGS = 'SETTINGS',
  MANUAL = 'MANUAL',
}

export enum DeviceRole {
  UNSET = 'UNSET',
  GROUND_CONTROL = 'GROUND_CONTROL',
  ONBOARD = 'ONBOARD',
}

export enum FlightMode {
  STABILIZE = 'STABILIZE',
  ALT_HOLD = 'ALT_HOLD',
  LOITER = 'LOITER',
  AUTO = 'AUTO',
  GUIDED = 'GUIDED',
  RTL = 'RTL',
  LAND = 'LAND',
  CIRCLE = 'CIRCLE',
}

export enum MissionStatus {
  IDLE = 'IDLE',
  UPLOADED = 'UPLOADED',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
}

export enum OrchestrationMode {
  DIRECT_P2P = 'DIRECT_P2P',
  GOOGLE_CLOUD_SIGNALING = 'GOOGLE_CLOUD_SIGNALING',
  CUSTOM_RELAY = 'CUSTOM_RELAY',
}

export type DroneAction = 
  | 'PITCH' 
  | 'ROLL' 
  | 'YAW' 
  | 'THROTTLE' 
  | 'MODE_STABILIZE' 
  | 'MODE_LOITER' 
  | 'MODE_RTL' 
  | 'MODE_AUTO'
  | 'MODE_GUIDED'
  | 'MODE_LAND'
  | 'MODE_CIRCLE'
  | 'SERVO_TOGGLE' 
  | 'CAMERA_SHUTTER' 
  | 'VIDEO_RECORD'
  | 'CAMERA_TILT'
  | 'CAMERA_ZOOM'
  | 'FLASHLIGHT_TOGGLE'
  | 'ARM_DISARM_TOGGLE'
  | 'EMERGENCY_RTL'
  | 'NONE';

export interface JoystickMapping {
  axes: Record<number, DroneAction>;
  buttons: Record<number, DroneAction>;
  throttleMode: 'SPRING' | 'STICKY';
  throttleSensitivity: number;
}

export interface NetworkInfo {
  type: '4G' | '5G' | 'LTE' | 'WiFi';
  latency: number; // ms
  signalStrength: number; // dBm
  packetLoss: number;
}

export interface DeviceHardwareStatus {
  id: string;
  name: string;
  battery: number;
  temperature: number;
  cameraActive: boolean;
  flashlight: boolean;
  network: NetworkInfo;
}

export interface TelemetryData {
  altitude: number;
  groundSpeed: number;
  airSpeed: number;
  throttle: number;
  battery: number;
  hdop: number;
  satellites: number;
  pitch: number;
  roll: number;
  yaw: number;
  currentLat: number;
  currentLng: number;
  cameraTilt: number; 
  cameraZoom: number; 
  mavlinkHeartbeat: boolean;
  isArmed: boolean;
  failsafeActive: boolean;
  emergencyTriggered: boolean;
  flightMode: FlightMode;
  onboardDevice: DeviceHardwareStatus;
  gcsDevice: DeviceHardwareStatus;
  fpvControlActive: boolean;
  activeMission: Waypoint[] | null;
  missionStatus: MissionStatus;
}

export type WaypointAction = 
  | 'WAYPOINT' 
  | 'TAKEOFF' 
  | 'LAND' 
  | 'RTL' 
  | 'SERVO_OPEN' 
  | 'SERVO_CLOSE' 
  | 'LOITER' 
  | 'SURVEY_GRID' 
  | 'SPRAY_START' 
  | 'SPRAY_STOP';

export interface Waypoint {
  id: string;
  lat: number;
  lng: number;
  alt: number; 
  action: WaypointAction;
  speed?: number; 
  param1?: number; 
  param2?: number; 
  isEditing?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface OnboardIdentity {
  name: string;
  password?: string;
}

export interface ServerConfig {
  serverUrl: string;
  accessCode: string;
  groupId: string;
  isLocal: boolean;
  port: string;
  orchestration: OrchestrationMode;
  role: DeviceRole;
  identity?: OnboardIdentity;
}
