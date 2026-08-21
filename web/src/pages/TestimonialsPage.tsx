import { Container, Grid, Paper, Typography, Box } from '@mui/material';
import SectionHeading from '../components/common/SectionHeading';
import SpikeBubble from '../components/common/SpikeBubble';
import { TESTIMONIALS } from '../content/testimonials';

/** Testimonials grid with Spike's comic remarks. */
export default function TestimonialsPage() {
  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <SectionHeading title="学员反馈" subtitle="家长和学员的真实口碑" />
      <Grid container spacing={3}>
        {TESTIMONIALS.map((t) => (
          <Grid item xs={12} md={6} key={`${t.name}-${t.role}`}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 4,
                height: '100%',
                border: '1px solid rgba(31,26,46,0.08)',
              }}
            >
              <Typography variant="body1" sx={{ fontStyle: 'italic', lineHeight: 1.7 }}>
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
  );
}
