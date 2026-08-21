import { Box, Container, Grid, Paper, Typography } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CalculateIcon from '@mui/icons-material/Calculate';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import SectionHeading from '../common/SectionHeading';

const FEATURES = [
  {
    icon: <MenuBookIcon fontSize="large" />,
    title: '权威课程',
    desc: 'CAIE 2025–2026 考纲逐条拆解，知识点结构化呈现，复习不漏项。',
  },
  {
    icon: <CalculateIcon fontSize="large" />,
    title: '计算笔记本',
    desc: '公式与推导随身记，Spike 帮你把算理一次讲透。',
  },
  {
    icon: <SmartToyIcon fontSize="large" />,
    title: 'Spike AI 助教',
    desc: '斗牛梗助教随时提问，用汤姆和杰瑞的方式把难点讲明白。',
  },
];

/** Three-column service feature row. */
export default function FeatureTriple() {
  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <SectionHeading title="服务特色" subtitle="为什么学生和家长都选 SpikeNotes" />
      <Grid container spacing={3}>
        {FEATURES.map((f) => (
          <Grid item xs={12} md={4} key={f.title}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 4,
                border: '1px solid rgba(31,26,46,0.08)',
                height: '100%',
                textAlign: 'center',
              }}
            >
              <Box sx={{ color: 'primary.main', mb: 1 }}>{f.icon}</Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {f.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                {f.desc}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
