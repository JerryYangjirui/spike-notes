import { Modal, Box, Typography, Stack, Button, Paper, Grid, Chip } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { type SubjectKey } from '../data/vocab';
import { type QuizMode } from '../lib/vocabDistractor';
import { VocabStore } from '../lib/vocabStorage';

/** Outcome of one learning round, shown in the end-of-session report. */
export interface SessionResult {
  subject: SubjectKey;
  mode: QuizMode;
  total: number;
  /** Words attempted. */
  learned: number;
  /** Words answered correctly on the first tap (no wrong taps). */
  correct: number;
  /** Words that had at least one wrong tap. */
  wrong: number;
  durationMs: number;
  /** English words the user made mistakes on. */
  mistakes: string[];
}

function fmtDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m} 分 ${s % 60} 秒` : `${s} 秒`;
}

export interface SessionReportModalProps {
  open: boolean;
  result: SessionResult | null;
  onClose: () => void;
  onRestart: () => void;
}

/** Modal shown when a learning round finishes (P1 单轮学习报告). */
export function SessionReportModal({ open, result, onClose, onRestart }: SessionReportModalProps) {
  const accuracy = result && result.learned > 0 ? Math.round((result.correct / result.learned) * 100) : 0;
  return (
    <Modal open={open} onClose={onClose} aria-label="学习报告">
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '92%', sm: 460 },
          maxHeight: '90vh',
          overflowY: 'auto',
          outline: 'none',
        }}
      >
        <Paper sx={{ p: 4, borderRadius: 4, textAlign: 'center' }}>
          <EmojiEventsIcon sx={{ fontSize: 56, color: 'secondary.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 1 }}>
            本轮尖峰词汇完成！
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {result?.subject.toUpperCase()} · {result?.mode === 'cn2en' ? '中→英' : '英→中'}
          </Typography>

          <Grid container spacing={1.5} sx={{ mt: 2 }}>
            <ReportStat label="已学" value={result?.learned ?? 0} color="#6D58FF" />
            <ReportStat label="全对" value={result?.correct ?? 0} color="#2E7D32" />
            <ReportStat label="有错" value={result?.wrong ?? 0} color="#E23B3B" />
            <ReportStat label="正确率" value={`${accuracy}%`} color="#F59E0B" />
          </Grid>

          <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Chip label={`耗时 ${result ? fmtDuration(result.durationMs) : '—'}`} variant="outlined" />
            <Chip label={`错词 ${result?.mistakes.length ?? 0}`} variant="outlined" color="error" />
          </Stack>

          {result && result.mistakes.length > 0 && (
            <Box sx={{ mt: 2, textAlign: 'left' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                需要多练的单词：
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap', gap: 0.5 }}>
                {result.mistakes.map((w) => (
                  <Chip key={w} label={w} size="small" color="error" variant="outlined" />
                ))}
              </Stack>
            </Box>
          )}

          <Stack direction="row" spacing={1.5} sx={{ mt: 3, justifyContent: 'center' }}>
            <Button variant="outlined" color="primary" onClick={onRestart}>
              再学一轮
            </Button>
            <Button variant="contained" color="primary" onClick={onClose}>
              返回
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Modal>
  );
}

function ReportStat({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <Grid item xs={6} sm={3}>
      <Paper elevation={0} sx={{ p: 1.5, borderRadius: 4, bgcolor: 'rgba(31,26,46,0.03)' }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color }}>
          {value}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {label}
        </Typography>
      </Paper>
    </Grid>
  );
}

export interface VocabReportProps {
  store: VocabStore;
}

/** Aggregate learning report page (P1). */
export default function VocabReport({ store }: VocabReportProps) {
  const all = store.list();
  const learned = all.length;
  const wrong = all.filter((w) => w.wrongCount > 0).length;
  const mastered = all.filter((w) => w.reps >= 4 && w.wrongCount === 0).length;
  const favorites = all.filter((w) => w.favorite).length;
  const totalWrong = all.reduce((s, w) => s + w.wrongCount, 0);
  const accuracy = learned > 0 ? Math.round(((learned * 2 - totalWrong) / (learned * 2 || 1)) * 100) : 0;

  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
        学习报告
      </Typography>
      <Grid container spacing={1.5}>
        <ReportStat label="已学单词" value={learned} color="#6D58FF" />
        <ReportStat label="掌握" value={mastered} color="#2E7D32" />
        <ReportStat label="错词" value={wrong} color="#E23B3B" />
        <ReportStat label="收藏" value={favorites} color="#F59E0B" />
      </Grid>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
        累计答错 {totalWrong} 次 · 估算正确率 {accuracy}%（按每词答错次数粗略折算）。
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
        数据仅保存在你自己的浏览器本地（localStorage），不会上传服务器。
      </Typography>
    </Box>
  );
}
