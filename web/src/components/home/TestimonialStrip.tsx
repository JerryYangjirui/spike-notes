import { Container, Grid, Paper, Typography, Box } from '@mui/material';
import SectionHeading from '../common/SectionHeading';
import SpikeBubble from '../common/SpikeBubble';
import { TESTIMONIALS } from '../../content/testimonials';

/** Customer feedback strip — a few testimonials with Spike's comic remarks. */
export default function TestimonialStrip() {
  const items = TESTIMONIALS.slice(0, 3);
  return (
    <Box sx={{ bgcolor: 'background.paper', py: 6 }}>
      <Container maxWidth="lg">
        <SectionHeading title="学员反馈" subtitle="家长和学员的真实口碑" />
        <Grid container spacing={3}>
          {items.map((t) => (
            <Grid item xs={12} md={4} key={t.name}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: 4,
                  height: '100%',
                  border: '1px solid rgba(31,26,46,0.08)',
                }}
              >
                <Typography variant="body2" sx={{ fontStyle: 'italic', lineHeight: 1.7 }}>
                  “{t.quote}”
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mt: 1.5 }}>
                  {t.name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {t.role}
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <SpikeBubble tone="prompt" text={t.spikeComment} />
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
