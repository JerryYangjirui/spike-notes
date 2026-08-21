import { Container, Grid, Paper, Typography, Box, Chip, Divider } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import SpikeAvatar from '../components/common/SpikeAvatar';
import DisabledCard from '../components/common/DisabledCard';
import SectionHeading from '../components/common/SectionHeading';
import { TRACKS, IGCSE_SUBJECTS } from '../config/nav';
import { getAllSubjects, getSubjectBySyllabus } from '../data/knowledge';
import { subjectColorOf } from '../theme/theme';

const kpCount = (syllabus: string): number =>
  getSubjectBySyllabus(syllabus)?.topics.reduce((n, t) => n + t.knowledge_points.length, 0) ?? 0;

/** Curriculum page: active IGCSE track + disabled reserved tracks + subject list. */
export default function CoursesPage() {
  const igcse = TRACKS.find((t) => t.id === 'igcse');
  const others = TRACKS.filter((t) => t.id !== 'igcse');
  const subjects = getAllSubjects();

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
        <SpikeAvatar size={48} />
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.main' }}>
            先选赛道，再开练
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Spike：IGCSE 现在是主场，其他体系正在路上。
          </Typography>
        </Box>
      </Box>

      <SectionHeading title="课程体系" subtitle="选择适合你的国际课程轨道" align="left" />

      {/* IGCSE active big card */}
      <Paper
        elevation={0}
        sx={{
          p: 4,
          borderRadius: '4px',
          bgcolor: 'primary.light',
          border: '2px solid',
          borderColor: 'primary.main',
          mb: 3,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
              IGCSE（激活）
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.primary', mt: 0.5 }}>
              CAIE 2025–2026 · 三科全覆盖
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 3 }}>
            {subjects.map((s) => (
              <Box key={s.syllabus} sx={{ textAlign: 'center' }}>
                <Typography variant="h4" sx={{ fontWeight: 800, color: subjectColorOf(s.syllabus) }}>
                  {kpCount(s.syllabus)}
                </Typography>
                <Typography variant="caption">
                  {s.subject} {s.syllabus}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
          {subjects.map((s) => (
            <Chip
              key={s.syllabus}
              label={`进入 ${s.subject}`}
              component={RouterLink}
              to={`/subject/${s.syllabus}`}
              clickable
              color="primary"
            />
          ))}
        </Box>
      </Paper>

      {/* Disabled reserved tracks */}
      <Grid container spacing={3}>
        {others.map((t) => (
          <Grid item xs={12} sm={4} key={t.id}>
            <DisabledCard title={t.name} badge={t.badge} hint={t.hint} />
          </Grid>
        ))}
      </Grid>

      {/* Subject list inside IGCSE: active + disabled CS / Bio */}
      <Box sx={{ mt: 5 }}>
        <Divider sx={{ mb: 3 }} />
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
          IGCSE 科目
        </Typography>
        <Grid container spacing={3}>
          {IGCSE_SUBJECTS.map((sub) =>
            sub.enabled ? (
              <Grid item xs={12} sm={6} md={4} key={sub.syllabus}>
                <Paper
                  elevation={0}
                  sx={{
                    bgcolor: 'background.paper',
                    borderRadius: '4px',
                    minHeight: 96,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderTop: '1.5px solid',
                    borderRight: '1.5px solid',
                    borderBottom: '1.5px solid',
                    borderLeft: '1.5px solid',
                    borderColor: subjectColorOf(sub.syllabus),
                    transition: 'box-shadow .2s',
                    '&:hover': { boxShadow: 6 },
                  }}
                >
                  <Box
                    component={RouterLink}
                    to={`/subject/${sub.syllabus}`}
                    sx={{
                      p: 3,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 0.5,
                      textDecoration: 'none',
                      color: 'inherit',
                      width: '100%',
                      height: '100%',
                    }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {sub.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: subjectColorOf(sub.syllabus) }}>
                      CAIE {sub.syllabus}
                    </Typography>
                  </Box>
                </Paper>
              </Grid>
            ) : (
              <Grid item xs={12} sm={6} md={4} key={sub.syllabus}>
                <DisabledCard title={sub.name} badge={sub.badge} hint={sub.hint} />
              </Grid>
            ),
          )}
        </Grid>
      </Box>
    </Container>
  );
}
