import { Box, Container, Typography, Avatar } from '@mui/material';
import ForumIcon from '@mui/icons-material/Forum';
import CodeIcon from '@mui/icons-material/Code';
import SchoolIcon from '@mui/icons-material/School';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import SyncIcon from '@mui/icons-material/Sync';

const BADGES = [
  { icon: <ForumIcon />, label: '互动课程' },
  { icon: <CodeIcon />, label: '在线开发' },
  { icon: <SchoolIcon />, label: '优秀导师' },
  { icon: <SmartToyIcon />, label: '智能助教' },
  { icon: <SyncIcon />, label: '实时协作' },
];

/** "为学生量身定制" — 5 circular badges. */
export default function BadgeRow() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, textAlign: 'center', mb: 3 }}>
        为学生量身定制
      </Typography>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: { xs: 3, md: 6 },
        }}
      >
        {BADGES.map((b) => (
          <Box key={b.label} sx={{ textAlign: 'center', width: 96 }}>
            <Avatar
              sx={{
                width: 72,
                height: 72,
                mx: 'auto',
                bgcolor: 'primary.light',
                color: 'primary.main',
                mb: 1,
              }}
            >
              {b.icon}
            </Avatar>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {b.label}
            </Typography>
          </Box>
        ))}
      </Box>
    </Container>
  );
}
