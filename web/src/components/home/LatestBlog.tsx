import { Container, Grid, Paper, Typography, Box } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link as RouterLink } from 'react-router-dom';
import SectionHeading from '../common/SectionHeading';
import { BLOG_POSTS } from '../../content/blog';

/** Latest blog — 3 most recent posts. */
export default function LatestBlog() {
  const posts = BLOG_POSTS.slice(0, 3);
  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <SectionHeading title="最新博客" subtitle="Spike 的学习笔记与备考心得" />
      <Grid container spacing={3}>
        {posts.map((p) => (
          <Grid item xs={12} md={4} key={p.slug}>
            <Paper
              component={RouterLink}
              to={`/blog/${p.slug}`}
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 4,
                textDecoration: 'none',
                color: 'inherit',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid rgba(31,26,46,0.08)',
                transition: 'box-shadow .2s',
                '&:hover': { boxShadow: 6 },
              }}
            >
              <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 800 }}>
                {p.tag} · {p.date}
              </Typography>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 0.5 }}>
                {p.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1, flexGrow: 1 }}>
                {p.excerpt}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'primary.main', fontWeight: 800, mt: 2 }}>
                阅读 <ArrowForwardIcon fontSize="small" />
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
