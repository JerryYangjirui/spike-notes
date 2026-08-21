import { Container, Grid, Paper, Typography, Box } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link as RouterLink } from 'react-router-dom';
import { subjectColorOf } from '../../theme/theme';
import { getAllSubjects } from '../../data/knowledge';
import SpikeAvatar from '../common/SpikeAvatar';
import SectionHeading from '../common/SectionHeading';

/** Featured IGCSE subject cards linking into the subject pages. */
export default function CourseCards() {
  const subjects = getAllSubjects();
  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <SectionHeading title="精选课程" subtitle="IGCSE 三大学科，点进去就能学" />
      <Grid container spacing={3}>
        {subjects.map((s) => {
          const color = subjectColorOf(s.syllabus);
          return (
            <Grid item xs={12} md={4} key={s.syllabus}>
              <Paper
                component={RouterLink}
                to={`/subject/${s.syllabus}`}
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: '4px',
                  textDecoration: 'none',
                  color: 'inherit',
                  borderTop: `6px solid ${color}`,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'box-shadow .2s',
                  '&:hover': { boxShadow: 6 },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {s.subject}
                  </Typography>
                  <SpikeAvatar size={36} />
                </Box>
                <Typography variant="caption" sx={{ color }}>
                  CAIE {s.syllabus}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1, flexGrow: 1 }}>
                  {s.meta.角色}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color, fontWeight: 800, mt: 2 }}>
                  进入科目 <ArrowForwardIcon fontSize="small" />
                </Box>
              </Paper>
            </Grid>
          );
        })}
      </Grid>
    </Container>
  );
}
