import { Box, Paper, Typography, Card, CardContent, alpha, Stack } from '@mui/material';
import type { ElementType } from 'react';
import { useDashboardStore } from '../store/dashboardStore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import BoltIcon from '@mui/icons-material/Bolt';
import PeopleIcon from '@mui/icons-material/People';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SpeedIcon from '@mui/icons-material/Speed';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit: string;
  icon: ElementType;
  color: string;
}

const MetricCard = ({ title, value, unit, icon: Icon, color }: MetricCardProps) => (
  <Card
    sx={{
      flex: '1 1 0',
      minWidth: { xs: '100%', sm: 'calc(50% - 12px)', md: 'calc(25% - 18px)' },
      background: `linear-gradient(135deg, ${alpha(color, 0.1)} 0%, ${alpha(color, 0.05)} 100%)`,
      border: `1px solid ${alpha(color, 0.2)}`,
      transition: 'transform 0.2s, box-shadow 0.2s',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: `0 8px 24px ${alpha(color, 0.25)}`,
      }
    }}
  >
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="body2" color="text.secondary" fontWeight={600}>
          {title}
        </Typography>
        <Box
          sx={{
            p: 1,
            borderRadius: 2,
            bgcolor: alpha(color, 0.15),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Icon sx={{ color, fontSize: 24 }} />
        </Box>
      </Box>
      <Typography variant="h3" fontWeight={700} sx={{ color, mb: 0.5 }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {unit}
      </Typography>
    </CardContent>
  </Card>
);

export const KPICharts = () => {
  const kpiHistory = useDashboardStore((state) => state.kpiHistory);

  const displayData = kpiHistory.slice(-100);

  const latestData = displayData.length > 0 ? displayData[displayData.length - 1] : null;
  const totalPower = latestData
    ? Math.round(latestData.dynamic_W_servers + latestData.idle_W_servers + latestData.W_links)
    : 0;
  const rejectionRate =
    latestData && latestData.total_requests > 0
      ? (latestData.total_rejected / latestData.total_requests) * 100
      : 0;

  return (
    <Box>
      {/* Metrics Overview */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 3,
          mb: 3
        }}
      >
        <MetricCard
          title="Active Users"
          value={latestData?.active_users || 0}
          unit="users online"
          icon={PeopleIcon}
          color="#10b981"
        />
        <MetricCard
          title="Total Power"
          value={totalPower.toLocaleString()}
          unit="watts"
          icon={BoltIcon}
          color="#f59e0b"
        />
        <MetricCard
          title="Total Requests"
          value={latestData?.total_requests || 0}
          unit="requests"
          icon={AssessmentIcon}
          color="#3b82f6"
        />
        <MetricCard
          title="Rejection Rate"
          value={`${rejectionRate.toFixed(1)}%`}
          unit={rejectionRate > 10 ? 'needs attention' : 'healthy'}
          icon={SpeedIcon}
          color={rejectionRate > 10 ? '#ef4444' : '#10b981'}
        />
      </Box>

      {/* Charts */}
      <Stack spacing={3}>
        {/* Top Row - Power and Users */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', lg: 'row' },
            gap: 3
          }}
        >
          {/* Power Consumption Chart */}
          <Paper
            elevation={0}
            sx={{
              flex: { xs: '1 1 100%', lg: '2 1 0' },
              p: { xs: 2, sm: 3 },
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              background: 'linear-gradient(to bottom, rgba(255,255,255,0.9), rgba(255,255,255,0.95))'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <BoltIcon sx={{ mr: 1, color: '#f59e0b' }} />
              <Typography variant="h6" fontWeight={600}>
                Power Consumption
              </Typography>
            </Box>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={displayData}>
                <defs>
                  <linearGradient id="colorDynamic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorIdle" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorLinks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="time"
                  label={{ value: 'Time (s)', position: 'insideBottom', offset: -5 }}
                  stroke="#6b7280"
                />
                <YAxis
                  label={{ value: 'Power (W)', angle: -90, position: 'insideLeft' }}
                  stroke="#6b7280"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="dynamic_W_servers"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorDynamic)"
                  name="Dynamic (Servers)"
                />
                <Area
                  type="monotone"
                  dataKey="idle_W_servers"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorIdle)"
                  name="Idle (Servers)"
                />
                <Area
                  type="monotone"
                  dataKey="W_links"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorLinks)"
                  name="Links"
                />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>

          {/* Active Users Chart */}
          <Paper
            elevation={0}
            sx={{
              flex: { xs: '1 1 100%', lg: '1 1 0' },
              p: { xs: 2, sm: 3 },
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              background: 'linear-gradient(to bottom, rgba(255,255,255,0.9), rgba(255,255,255,0.95))'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <PeopleIcon sx={{ mr: 1, color: '#10b981' }} />
              <Typography variant="h6" fontWeight={600}>
                Active Users
              </Typography>
            </Box>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={displayData}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="time"
                  label={{ value: 'Time (s)', position: 'insideBottom', offset: -5 }}
                  stroke="#6b7280"
                />
                <YAxis
                  label={{ value: 'Users', angle: -90, position: 'insideLeft' }}
                  stroke="#6b7280"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="active_users"
                  stroke="#10b981"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorUsers)"
                  name="Active Users"
                />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>
        </Box>

        {/* Request Handling Chart */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3 },
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            background: 'linear-gradient(to bottom, rgba(255,255,255,0.9), rgba(255,255,255,0.95))'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <AssessmentIcon sx={{ mr: 1, color: '#3b82f6' }} />
            <Typography variant="h6" fontWeight={600}>
              Request Handling
            </Typography>
          </Box>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={displayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="time"
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5 }}
                stroke="#6b7280"
              />
              <YAxis
                label={{ value: 'Requests', angle: -90, position: 'insideLeft' }}
                stroke="#6b7280"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="total_requests"
                stroke="#3b82f6"
                strokeWidth={3}
                name="Total Requests"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="total_rejected"
                stroke="#ef4444"
                strokeWidth={3}
                name="Rejected"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </Paper>
      </Stack>

      {/* Empty State */}
      {displayData.length === 0 && (
        <Paper
          elevation={0}
          sx={{
            p: 6,
            textAlign: 'center',
            border: '2px dashed',
            borderColor: 'divider',
            borderRadius: 2,
            mt: 3
          }}
        >
          <AssessmentIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No Data Available
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Start a simulation to see real-time metrics and visualizations
          </Typography>
        </Paper>
      )}
    </Box>
  );
};
