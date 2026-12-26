import { create } from 'zustand';

export const SIMULATION_STATUSES = [
  'idle',
  'running',
  'paused',
  'completed',
  'stopped',
  'error',
] as const;

export type SimulationStatus = (typeof SIMULATION_STATUSES)[number];

export function isSimulationStatus(value: unknown): value is SimulationStatus {
  return (
    typeof value === 'string' &&
    (SIMULATION_STATUSES as readonly string[]).includes(value)
  );
}

export interface KPIData {
  time: number;
  active_users: number;
  dynamic_W_servers: number;
  idle_W_servers: number;
  W_links: number;
  total_requests: number;
  total_rejected: number;
}

const KPI_NUMERIC_KEYS = [
  'time',
  'active_users',
  'dynamic_W_servers',
  'idle_W_servers',
  'W_links',
  'total_requests',
  'total_rejected',
] as const;

export function isKPIData(value: unknown): value is KPIData {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const data = value as Record<string, unknown>;
  return KPI_NUMERIC_KEYS.every((key) => typeof data[key] === 'number');
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface DashboardStore {
  connectionStatus: ConnectionStatus;
  setConnectionStatus: (status: ConnectionStatus) => void;

  simulationStatus: SimulationStatus;
  simulationError: string | null;
  setSimulationStatus: (status: SimulationStatus) => void;
  setSimulationError: (error: string | null) => void;

  kpiHistory: KPIData[];
  addKPIData: (data: KPIData) => void;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  connectionStatus: 'disconnected',
  setConnectionStatus: (status) => set({ connectionStatus: status }),

  simulationStatus: 'idle',
  simulationError: null,
  setSimulationStatus: (status) => set({ simulationStatus: status }),
  setSimulationError: (error) => set({ simulationError: error }),

  kpiHistory: [],
  addKPIData: (data) =>
    set((state) => ({
      kpiHistory: [...state.kpiHistory, data].slice(-1000),
    })),
}));
