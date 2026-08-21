import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  LinearProgress,
  Paper,
  Slider,
  Stack,
  Tab,
  Tabs,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SpikeAvatar from '../components/common/SpikeAvatar';
import { vocabData, VOCAB_SUBJECTS, type SubjectKey } from '../data/vocab';
import { getStore, VocabStore, type VocabPlan } from '../lib/vocabStorage';
import { planCounts } from '../lib/vocabScheduler';
import type { QuizMode } from '../lib/vocabDistractor';
import VocabLearn from './VocabLearn';
import VocabBook from './VocabBook';
import VocabReport from './VocabReport';

type View = 'home' | 'learn';

export default function VocabPage() {
  const store: VocabStore = useMemo(() => getStore(), []);
  const [subject, setSubject] = useState<SubjectKey>('math');
  const [mode, setMode] = useState<QuizMode>('cn2en');
  const [view, setView] = useState<View>('home');
  const [tab, setTab] = useState<'book' | 'report'>('book');

  const [plan, setPlan] = useState<VocabPlan>(() => store.getPlan());
  const entries = vocabData[subject];
  const counts = useMemo(() => planCounts(entries, (en) => store.get(en)), [entries, store, subject]);
  const estDays = Math.max(1, Math.ceil(counts.total / Math.max(1, plan.dailyGoal)));

  const activeSubject = VOCAB_SUBJECTS.find((s) => s.key === subject) ?? VOCAB_SUBJECTS[0];

  const handleStart = () => setView('learn');

  const handlePlanChange = (_e: Event, v: number | number[]) => {
    const val = Array.isArray(v) ? v[0] : v;
    store.setPlan({ dailyGoal: val });
    setPlan((prev) => ({ ...prev, dailyGoal: val }));
  };

  if (view === 'learn') {
    return (
      <VocabLearn
        subject={subject}
        mode={mode}
        batch={plan.dailyGoal}
        store={store}
        onExit={() => setView('home')}
      />
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" gap={2} sx={{ mb: 3, flexWrap: 'wrap' }}>
        <SpikeAvatar size={56} />
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.main' }}>
            尖峰词汇
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            IGCSE 词汇 · 中→英 / 英→中 · 艾宾浩斯间隔复习
          </Typography>
        </Box>
      </Stack>

      {/* Subject switch */}
      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
        {VOCAB_SUBJECTS.map((s) => {
          const isActive = subject === s.key;
          return (
            <Chip
              key={s.key}
              label={s.label}
              variant={isActive ? 'filled' : 'outlined'}
              onClick={() => setSubject(s.key)}
              sx={{
                fontWeight: 700,
                bgcolor: isActive ? s.color : 'transparent',
                color: isActive ? '#fff' : 'text.primary',
                borderColor: s.color,
                '&:hover': isActive ? undefined : { bgcolor: `${s.color}14` },
              }}
            />
          );
        })}
      </Stack>

      {/* Today's plan + start */}
      <Paper
        elevation={0}
        sx={{ p: 3, borderRadius: 4, border: '1px solid', borderColor: 'divider', mb: 3 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
          今日待办 · {activeSubject.label}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 1 }}>
          <Chip label={`需复习 ${counts.due - counts.newWords}`} color="warning" variant="outlined" />
          <Chip label={`新学 ${counts.newWords}`} color="primary" variant="outlined" />
          <Chip label={`本学科共 ${counts.total} 词`} variant="outlined" />
        </Stack>

        <Stack direction="row" spacing={3} sx={{ mt: 3, flexWrap: 'wrap', gap: 2 }} alignItems="center">
          <Box sx={{ minWidth: 220, flexGrow: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              每日目标：{plan.dailyGoal} 词（预计 {(estDays)} 天背完本学科）
            </Typography>
            <Slider
              value={plan.dailyGoal}
              onChange={handlePlanChange}
              min={5}
              max={100}
              step={5}
              size="small"
              sx={{ color: 'primary.main' }}
            />
          </Box>

          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              答题模式
            </Typography>
            <ToggleButtonGroup
              size="small"
              value={mode}
              exclusive
              onChange={(_e, v: QuizMode | null) => v && setMode(v)}
              sx={{ display: 'flex', mt: 0.5, bgcolor: 'background.paper', borderRadius: 4, border: '1px solid', borderColor: 'divider' }}
            >
              <ToggleButton value="cn2en" sx={{ borderRadius: 4, px: 2, textTransform: 'none', fontWeight: 700 }}>
                中→英
              </ToggleButton>
              <ToggleButton value="en2cn" sx={{ borderRadius: 4, px: 2, textTransform: 'none', fontWeight: 700 }}>
                英→中
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Button
            variant="contained"
            color="primary"
            size="large"
            startIcon={<PlayArrowIcon />}
            onClick={handleStart}
            disabled={counts.total === 0}
            sx={{ alignSelf: 'stretch' }}
          >
            开始学习
          </Button>
        </Stack>

        {counts.total === 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
            本学科词表为空，请稍候数据生成或切换其他学科。
          </Typography>
        )}
        <LinearProgress
          variant="determinate"
          value={counts.total === 0 ? 0 : (store.list().length / counts.total) * 100}
          sx={{ height: 6, borderRadius: 4, mt: 3 }}
        />
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          已学习 {store.list().length} / {counts.total} 词
        </Typography>
      </Paper>

      {/* Book / Report tabs */}
      <Paper elevation={0} sx={{ p: 3, borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_e, v: 'book' | 'report') => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="单词本" value="book" sx={{ fontWeight: 700 }} />
          <Tab label="学习报告" value="report" sx={{ fontWeight: 700 }} />
        </Tabs>
        {tab === 'book' ? <VocabBook store={store} /> : <VocabReport store={store} />}
      </Paper>
    </Container>
  );
}
