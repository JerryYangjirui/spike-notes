import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Chip,
  Container,
  Grid,
  Box,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SpikeAvatar from '../components/common/SpikeAvatar';
import KnowledgeCard from '../components/knowledge/KnowledgeCard';
import TopicAnchorNav, { AnchorTopic } from '../components/knowledge/TopicAnchorNav';
import { getSubjectBySyllabus } from '../data/knowledge';
import { subjectColorOf } from '../theme/theme';
import NotFoundPage from './NotFoundPage';
import chaseUrl from '../assets/tomjerry-chase.svg';

/** Subject detail page (core): group/sub-group drill-down anchor nav + collapsible groups. */
export default function SubjectPage() {
  const { syllabus = '' } = useParams();
  const subject = getSubjectBySyllabus(syllabus);
  const [activeId, setActiveId] = useState<string>('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // 初始化展开状态：所有分组、子分组默认展开
  useEffect(() => {
    if (!subject) return;
    const init: Record<string, boolean> = {};
    subject.topics.forEach((t) => {
      (t.groups ?? []).forEach((g) => (init[g.id] = true));
      (t.sub_groups ?? []).forEach((sg) => (init[sg.id] = true));
    });
    setExpanded(init);
  }, [subject]);

  // 锚点观察：topic / group / sub-group 区块都观察，active 取最深的可见区块
  useEffect(() => {
    if (!subject) return;
    const ids: string[] = [];
    subject.topics.forEach((t) => {
      ids.push(`topic-${t.id}`);
      (t.groups ?? []).forEach((g) => ids.push(`group-${g.id}`));
      (t.sub_groups ?? []).forEach((sg) => ids.push(`subgroup-${sg.id}`));
    });
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        visible.sort((a, b) => ids.indexOf(a.target.id) - ids.indexOf(b.target.id));
        setActiveId(visible[0].target.id.replace(/^(topic|group|subgroup)-/, ''));
      },
      { rootMargin: '-80px 0px -70% 0px', threshold: 0 },
    );
    els.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [subject]);

  if (!subject) return <NotFoundPage />;

  const color = subjectColorOf(subject.syllabus);
  const topicList: AnchorTopic[] = subject.topics.map((t) => ({
    id: t.id,
    name: t.name,
    groups: (t.groups ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      sub_groups: (t.sub_groups ?? [])
        .filter((sg) => sg.parent === g.id)
        .map((sg) => ({ id: sg.id, name: sg.name })),
    })),
  }));
  const current = activeId || subject.topics[0]?.id || '';

  const handleSelect = (id: string, kind: 'topic' | 'group' | 'subgroup') => {
    const anchor = `${kind}-${id}`;
    setActiveId(id);
    if (kind === 'group' || kind === 'subgroup') {
      setExpanded((prev) => ({ ...prev, [id]: true })); // 点击导航时自动展开
    }
    const el = document.getElementById(anchor);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      {/* Subject header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          mb: 3,
          flexWrap: 'wrap',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <SpikeAvatar size={56} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color }}>
              IGCSE {subject.subject} {subject.syllabus}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {subject.meta.角色}
            </Typography>
          </Box>
        </Box>
        <Box
          component="img"
          src={chaseUrl}
          alt="Tom 追 Jerry 卡通场景"
          sx={{ width: { xs: 160, md: 220 }, height: 'auto', opacity: 0.95 }}
        />
      </Box>

      <Grid container spacing={4}>
        {/* Desktop sticky sidebar */}
        <Grid item md={3} sx={{ display: { xs: 'none', md: 'block' } }}>
          <TopicAnchorNav topics={topicList} activeId={current} onSelect={handleSelect} />
        </Grid>

        <Grid item xs={12} md={9}>
          {/* Mobile tab row */}
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            <TopicAnchorNav topics={topicList} activeId={current} onSelect={handleSelect} />
          </Box>

          {subject.topics.map((t) => {
            const groups = t.groups ?? [];
            const subGroups = t.sub_groups ?? [];
            const groupSet = new Set(groups.map((g) => g.id));
            const subGroupSet = new Set(subGroups.map((s) => s.id));
            const byGroup: Record<string, typeof t.knowledge_points> = {};
            const bySubGroup: Record<string, typeof t.knowledge_points> = {};
            const orphans: typeof t.knowledge_points = [];
            for (const kp of t.knowledge_points) {
              if (kp.parent && subGroupSet.has(kp.parent)) {
                (bySubGroup[kp.parent] ||= []).push(kp);
              } else if (kp.parent && groupSet.has(kp.parent)) {
                (byGroup[kp.parent] ||= []).push(kp);
              } else {
                orphans.push(kp);
              }
            }
            return (
              <Box key={t.id} id={`topic-${t.id}`} sx={{ scrollMarginTop: 80, mb: 4 }}>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 2, color }}>
                  {t.name}
                </Typography>

                {groups.map((g) => {
                  const directCards = byGroup[g.id] ?? [];
                  const subOfG = subGroups.filter((sg) => sg.parent === g.id);
                  const groupKpCount =
                    directCards.length +
                    subOfG.reduce((sum, sg) => sum + (bySubGroup[sg.id]?.length ?? 0), 0);
                  if (subOfG.length === 0 && directCards.length === 0) return null;
                  return (
                    <Accordion
                      key={g.id}
                      id={`group-${g.id}`}
                      expanded={expanded[g.id] ?? true}
                      onChange={(_, isExp) =>
                        setExpanded((prev) => ({ ...prev, [g.id]: isExp }))
                      }
                      disableGutters
                      elevation={0}
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: '4px',
                        mb: 2,
                        overflow: 'hidden',
                        scrollMarginTop: 80,
                        '&:before': { display: 'none' },
                      }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMoreIcon sx={{ color }} />}
                        sx={{ px: 2, py: 1, bgcolor: 'action.hover' }}
                      >
                        <Box
                          component="span"
                          sx={{
                            fontSize: 13,
                            fontWeight: 800,
                            bgcolor: color,
                            color: '#fff',
                            px: 1,
                            py: 0.25,
                            borderRadius: 4,
                            lineHeight: 1.4,
                            mr: 1,
                          }}
                        >
                          {g.id}
                        </Box>
                        <Typography sx={{ fontWeight: 700, color }}>{g.name}</Typography>
                        <Chip
                          size="small"
                          label={`${groupKpCount} 条`}
                          sx={{
                            ml: 'auto',
                            height: 20,
                            '& .MuiChip-label': { fontSize: 11 },
                          }}
                        />
                      </AccordionSummary>
                      <AccordionDetails sx={{ px: { xs: 1, md: 2 }, pt: 1.5 }}>
                        {/* 子分组（4 层） */}
                        {subOfG.map((sg) => {
                          const cards = bySubGroup[sg.id] ?? [];
                          return (
                            <Accordion
                              key={sg.id}
                              id={`subgroup-${sg.id}`}
                              expanded={expanded[sg.id] ?? true}
                              onChange={(_, isExp) =>
                                setExpanded((prev) => ({ ...prev, [sg.id]: isExp }))
                              }
                              disableGutters
                              elevation={0}
                              sx={{
                                border: '1px solid',
                                borderColor: 'divider',
                                borderRadius: '4px',
                                mb: 1.5,
                                overflow: 'hidden',
                                scrollMarginTop: 80,
                                '&:before': { display: 'none' },
                              }}
                            >
                              <AccordionSummary
                                expandIcon={<ExpandMoreIcon sx={{ color, fontSize: 18 }} />}
                                sx={{ px: 1.5, py: 0.75, bgcolor: 'background.default' }}
                              >
                                <Box
                                  component="span"
                                  sx={{
                                    fontSize: 11,
                                    fontWeight: 800,
                                    bgcolor: color,
                                    color: '#fff',
                                    px: 0.75,
                                    py: 0.2,
                                    borderRadius: 4,
                                    lineHeight: 1.3,
                                    mr: 1,
                                    opacity: 0.85,
                                  }}
                                >
                                  {sg.id}
                                </Box>
                                <Typography sx={{ fontWeight: 700, fontSize: 14, color }}>
                                  {sg.name}
                                </Typography>
                                <Chip
                                  size="small"
                                  label={`${cards.length} 条`}
                                  sx={{
                                    ml: 'auto',
                                    height: 18,
                                    '& .MuiChip-label': { fontSize: 10 },
                                  }}
                                />
                              </AccordionSummary>
                              <AccordionDetails sx={{ px: { xs: 0.5, md: 1 }, pt: 1 }}>
                                <Grid container spacing={2}>
                                  {cards.map((kp) => (
                                    <Grid item xs={12} key={kp.id}>
                                      <KnowledgeCard kp={kp} subjectColor={color} />
                                    </Grid>
                                  ))}
                                </Grid>
                              </AccordionDetails>
                            </Accordion>
                          );
                        })}
                        {/* 该 group 下直接挂的卡（无子分组，或 legacy 3 级） */}
                        {directCards.length > 0 && (
                          <Grid container spacing={2}>
                            {directCards.map((kp) => (
                              <Grid item xs={12} key={kp.id}>
                                <KnowledgeCard kp={kp} subjectColor={color} />
                              </Grid>
                            ))}
                          </Grid>
                        )}
                      </AccordionDetails>
                    </Accordion>
                  );
                })}

                {orphans.length > 0 && (
                  <Grid container spacing={2}>
                    {orphans.map((kp) => (
                      <Grid item xs={12} key={kp.id}>
                        <KnowledgeCard kp={kp} subjectColor={color} />
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Box>
            );
          })}
        </Grid>
      </Grid>
    </Container>
  );
}
