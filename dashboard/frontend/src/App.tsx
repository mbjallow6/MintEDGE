import { Box, CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { Header } from './components/Header';
import { KPICharts } from './components/KPICharts';
import { SimulationControls } from './components/SimulationControls';
import { useWebSocket } from './hooks/useWebSocket';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#667eea',
    },
    secondary: {
      main: '#764ba2',
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h5: {
      fontWeight: 700,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        },
      },
    },
  },
});

function App() {
  // Initialize WebSocket connection
  useWebSocket();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          background: 'linear-gradient(to bottom, #f8fafc 0%, #e2e8f0 100%)',
        }}
      >
        <Header />
        <Box sx={{ flexGrow: 1, width: '100%', p: { xs: 2, sm: 3 } }}>
          <SimulationControls />
          <KPICharts />
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;
