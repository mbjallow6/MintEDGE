import { Alert, Button, Paper, Stack, Typography } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useEffect, useState } from 'react';
import { API_URL, readErrorDetail } from '../api';
import { isSimulationStatus, useDashboardStore } from '../store/dashboardStore';

const SIMULATION_TIME_SECONDS = 60;
const SIMULATION_SEED = 42;
const DEMO_STREAM_SECONDS = 60;

type ActiveRun = 'demo' | 'simulation' | null;

export const SimulationControls = () => {
  const [activeRun, setActiveRun] = useState<ActiveRun>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const simulationStatus = useDashboardStore((state) => state.simulationStatus);
  const simulationError = useDashboardStore((state) => state.simulationError);
  const setSimulationStatus = useDashboardStore((state) => state.setSimulationStatus);

  useEffect(() => {
    if (
      simulationStatus === 'completed' ||
      simulationStatus === 'stopped' ||
      simulationStatus === 'error'
    ) {
      setActiveRun(null);
    }
    if (simulationStatus === 'error' && simulationError) {
      setError(simulationError);
    }
  }, [simulationStatus, simulationError]);

  useEffect(() => {
    let cancelled = false;

    const loadStatus = async () => {
      try {
        const response = await fetch(`${API_URL}/api/simulation/status`);
        if (!response.ok) {
          return;
        }

        const data: unknown = await response.json();
        if (cancelled || typeof data !== 'object' || data === null) {
          return;
        }

        const status = (data as { status?: unknown }).status;
        if (!isSimulationStatus(status)) {
          return;
        }

        setSimulationStatus(status);
        if (status === 'running' || status === 'paused') {
          setActiveRun('simulation');
          setStatusMessage('Simulation running.');
        }
      } catch {
        // Backend is unreachable; ConnectionStatus reports the error.
      }
    };

    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, [setSimulationStatus]);

  const handleDemoStream = async () => {
    setError(null);
    setLoading(true);
    setActiveRun('demo');
    setStatusMessage(`Demo stream running (${DEMO_STREAM_SECONDS}s)...`);
    try {
      const response = await fetch(`${API_URL}/api/demo/stream`, { method: 'POST' });
      if (!response.ok) {
        setError(await readErrorDetail(response, 'Demo stream request failed'));
      }
    } catch {
      setError('Could not reach backend. Is it running on port 8000?');
    } finally {
      setLoading(false);
      setActiveRun(null);
      setStatusMessage(null);
    }
  };

  const handleStartSimulation = async () => {
    setError(null);
    setLoading(true);
    setActiveRun('simulation');
    setStatusMessage('Starting MintEDGE simulation...');
    try {
      const response = await fetch(`${API_URL}/api/simulation/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          simulation_time: SIMULATION_TIME_SECONDS,
          seed: SIMULATION_SEED,
        }),
      });
      if (!response.ok) {
        setError(await readErrorDetail(response, 'Failed to start simulation'));
        setActiveRun(null);
        setStatusMessage(null);
      } else {
        setStatusMessage('Simulation running.');
      }
    } catch {
      setError('Could not reach backend. Is it running on port 8000?');
      setActiveRun(null);
      setStatusMessage(null);
    } finally {
      setLoading(false);
    }
  };

  const handleStopSimulation = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/simulation/stop`, { method: 'POST' });
      if (!response.ok) {
        setError(await readErrorDetail(response, 'Could not stop simulation.'));
        return;
      }
      setActiveRun(null);
      setStatusMessage(null);
    } catch {
      setError('Could not stop simulation.');
    } finally {
      setLoading(false);
    }
  };

  const isBusy = loading || activeRun !== null;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        mb: 3,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        background: 'linear-gradient(to bottom, rgba(255,255,255,0.9), rgba(255,255,255,0.95))',
      }}
    >
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Simulation Controls
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <Button
          variant="contained"
          startIcon={<PlayArrowIcon />}
          onClick={handleDemoStream}
          disabled={isBusy}
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            '&:hover': { background: 'linear-gradient(135deg, #5568d3 0%, #63408a 100%)' },
          }}
        >
          {`Demo Stream (${DEMO_STREAM_SECONDS}s)`}
        </Button>

        <Button
          variant="contained"
          startIcon={<PlayArrowIcon />}
          onClick={handleStartSimulation}
          disabled={isBusy}
          color="success"
        >
          {`Start Simulation (${SIMULATION_TIME_SECONDS}s)`}
        </Button>

        <Button
          variant="outlined"
          startIcon={<StopIcon />}
          onClick={handleStopSimulation}
          disabled={loading || activeRun !== 'simulation'}
          color="error"
        >
          Stop
        </Button>

        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => window.location.reload()}
          disabled={loading}
        >
          Reset
        </Button>
      </Stack>

      {activeRun !== null && statusMessage && (
        <Typography variant="body2" color="success.main" sx={{ mt: 2 }}>
          {statusMessage}
        </Typography>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
    </Paper>
  );
};
