import { Box, Container, Grid, Typography } from '@mui/material';
import SectionHeading from '../common/SectionHeading';

const POINTS = [
  { title: '国际 ⇄ 国内对照', desc: '一键切换 CAIE 定义与人教版章节，两套框架一起懂。' },
  { title: '真实验证', desc: '知识点直接挂载 PhET 等可交互实验，像在实验室一样验证概念。' },
  { title: '趣味 IP 代入', desc: 'Spike 斗牛梗 + Tom & Jerry 叙事，枯燥考纲也能好玩。' },
  { title: '权威考纲', desc: '严格对齐 CAIE 2025–2026 考纲，考点与易错点逐条标注。' },
];

/** "选择我们" — 4 selling points. */
export default function WhyUs() {
  return (
    <Box sx={{ bgcolor: 'background.paper', py: 6 }}>
      <Container maxWidth="lg">
        <SectionHeading title="选择我们" subtitle="四个理由，让国际课程不再难" align="center" />
        <Grid container spacing={3}>
          {POINTS.map((p, i) => (
            <Grid item xs={12} sm={6} md={3} key={p.title}>
              <Box sx={{ textAlign: 'center', px: 1 }}>
                <Typography
                  variant="h3"
                  sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1 }}
                >
                  {String(i + 1).padStart(2, '0')}
                </Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 1 }}>
                  {p.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  {p.desc}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
