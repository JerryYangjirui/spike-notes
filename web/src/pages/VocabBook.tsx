import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { VocabStore } from '../lib/vocabStorage';
import type { VocabState } from '../lib/vocabScheduler';

type BookTab = 'mastered' | 'learning' | 'wrong';

function relTime(ts: number, now: number): string {
  const diff = ts - now;
  if (diff <= 0) return '今天';
  const day = 86_400_000;
  if (diff < day) {
    const h = Math.floor(diff / 3_600_000);
    return h <= 0 ? '几小时内' : `${h} 小时后`;
  }
  const d = Math.ceil(diff / day);
  return `${d} 天后`;
}

/** Word book: 掌握 / 学习中 / 错词本 (P1). */
export default function VocabBook({ store }: { store: VocabStore }) {
  const [tab, setTab] = useState<BookTab>('learning');
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const all = store.list();
  const now = Date.now();

  const grouped = useMemo(() => {
    const mastered = all.filter((w) => w.reps >= 4 && w.wrongCount === 0);
    const learning = all.filter((w) => !(w.reps >= 4 && w.wrongCount === 0) && w.wrongCount === 0);
    const wrong = all.filter((w) => w.wrongCount > 0);
    return { mastered, learning, wrong };
  }, [all]);

  const rows: VocabState[] =
    tab === 'mastered' ? grouped.mastered : tab === 'wrong' ? grouped.wrong : grouped.learning;

  const exportWrong = () => {
    const json = store.exportWrongJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'spikenotes-wrong-words.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }} flexWrap="wrap" gap={1}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          单词本
        </Typography>
        {grouped.wrong.length > 0 && (
          <Button size="small" variant="outlined" color="error" startIcon={<DownloadIcon />} onClick={exportWrong}>
            导出错词本
          </Button>
        )}
      </Stack>

      <Tabs
        value={tab}
        onChange={(_e, v: BookTab) => setTab(v)}
        sx={{ mb: 2, minHeight: 36 }}
        variant={isMobile ? 'fullWidth' : 'standard'}
      >
        <Tab label={`学习中 (${grouped.learning.length})`} value="learning" sx={{ minHeight: 36, fontWeight: 700 }} />
        <Tab label={`掌握 (${grouped.mastered.length})`} value="mastered" sx={{ minHeight: 36, fontWeight: 700 }} />
        <Tab label={`错词本 (${grouped.wrong.length})`} value="wrong" sx={{ minHeight: 36, fontWeight: 700, color: 'error.main' }} />
      </Tabs>

      {rows.length === 0 ? (
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', borderRadius: 4, border: '1px dashed', borderColor: 'divider' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {tab === 'wrong' ? '还没有错词，继续保持！' : '还没有记录，去背一轮吧。'}
          </Typography>
        </Paper>
      ) : (
        <Paper elevation={0} sx={{ borderRadius: 4, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
          <Stack>
            {rows.map((w, i) => (
              <Box
                key={w.en}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  px: 2,
                  py: 1.25,
                  borderTop: i === 0 ? 'none' : '1px solid',
                  borderColor: 'divider',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <Typography variant="caption" sx={{ color: 'text.disabled', width: 28, flexShrink: 0 }}>
                  {i + 1}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: 'primary.main', width: 110, flexShrink: 0 }} noWrap>
                  {w.en}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', flexGrow: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {w.cn}
                </Typography>
                {w.wrongCount > 0 && (
                  <Chip label={`错 ${w.wrongCount}`} size="small" color="error" variant="outlined" />
                )}
                <Chip
                  label={tab === 'mastered' ? '已掌握' : relTime(w.nextReviewAt, now)}
                  size="small"
                  sx={{
                    bgcolor: tab === 'mastered' ? 'rgba(46,125,50,0.12)' : 'rgba(31,26,46,0.05)',
                    color: tab === 'mastered' ? '#2E7D32' : 'text.secondary',
                    fontWeight: 700,
                  }}
                />
              </Box>
            ))}
          </Stack>
        </Paper>
      )}
    </Box>
  );
}
