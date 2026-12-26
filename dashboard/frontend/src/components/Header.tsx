import { AppBar, Toolbar, Typography, Box, alpha } from '@mui/material';
import { ConnectionStatus } from './ConnectionStatus';
import DashboardIcon from '@mui/icons-material/Dashboard';

export const Header = () => {
  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderBottom: '1px solid',
        borderColor: 'divider'
      }}
    >
      <Toolbar sx={{ py: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
          <Box
            sx={{
              p: 1,
              borderRadius: 2,
              bgcolor: alpha('#ffffff', 0.2),
              display: 'flex',
              alignItems: 'center',
              mr: 2
            }}
          >
            <DashboardIcon sx={{ color: 'white', fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h5" component="div" fontWeight={700} sx={{ color: 'white' }}>
              MintEDGE Dashboard
            </Typography>
            <Typography variant="caption" sx={{ color: alpha('#ffffff', 0.9) }}>
              Real-time Edge Computing Simulation
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <ConnectionStatus />
        </Box>
      </Toolbar>
    </AppBar>
  );
};
