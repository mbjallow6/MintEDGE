import { Chip } from '@mui/material';
import { useDashboardStore } from '../store/dashboardStore';
import WifiIcon from '@mui/icons-material/Wifi';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import SyncIcon from '@mui/icons-material/Sync';
import ErrorIcon from '@mui/icons-material/Error';

export const ConnectionStatus = () => {
  const connectionStatus = useDashboardStore((state) => state.connectionStatus);

  const getStatusConfig = () => {
    switch (connectionStatus) {
      case 'connected':
        return {
          label: 'Connected',
          color: 'success' as const,
          icon: <WifiIcon />,
        };
      case 'connecting':
        return {
          label: 'Connecting...',
          color: 'warning' as const,
          icon: <SyncIcon className="rotating" />,
        };
      case 'disconnected':
        return {
          label: 'Disconnected',
          color: 'default' as const,
          icon: <WifiOffIcon />,
        };
      case 'error':
        return {
          label: 'Connection Error',
          color: 'error' as const,
          icon: <ErrorIcon />,
        };
    }
  };

  const config = getStatusConfig();

  return (
    <Chip
      icon={config.icon}
      label={config.label}
      color={config.color}
      size="small"
      variant="outlined"
    />
  );
};
