import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  LinearProgress,
  Modal,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import type { MouseEvent as ReactMouseEvent } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import MenuBookIcon from '@mui/icons-material/MenuBook';

import { vocabData, type SubjectKey, type VocabEntry } from '../data/vocab';
import { buildOptions, type QuizMode, type QuizOption } from '../lib/vocabDistractor';
import {
  applyResult,
  applyWrongClick,
  buildSession,
} from '../lib/vocabScheduler';
import { VocabStore } from '../lib/vocabStorage';
import { fetchDict, speak, type DictResult } from '../lib/vocabDict';
import EtymologyCard from '../components/EtymologyCard';
import { SessionReportModal, type SessionResult } from './VocabReport';
import { track } from '../lib/analytics';

const GREEN = '#2E7D32';
const PINK_BG = '#FBEAF0';
const PINK_FG = '#E24B4A';

export interface VocabLearnProps {
  subject: SubjectKey;
  mode: QuizMode;
  batch: number;
  store: VocabStore;
  onExit: () => void;
}

export default function VocabLearn({ subject, mode: initialMode, batch, store, onExit }: VocabLearnProps) {
  const entries = vocabData[subject];
  const pool = useMemo(() => entries, [entries]);

  const [mode, setMode] = useState<QuizMode>(initialMode);
  const [queue, setQueue] = useState<VocabEntry[]>([]);
  const [pos, setPos] = useState(0);
  const [options, setOptions] = useState<QuizOption[]>([]);
  const [wrongPicks, setWrongPicks] = useState<Set<number>>(new Set());
  const [answeredCorrect, setAnsweredCorrect] = useState(false);
  // 答错同样视为「已揭示答案」：标红错误项、高亮正确项、直接弹出解析
  const [answeredWrong, setAnsweredWrong] = useState(false);
  const [anyWrong, setAnyWrong] = useState(false);

  // Dictionary modal state
  const [showDict, setShowDict] = useState(false);
  const [dict, setDict] = useState<DictResult | null>(null);
  const [dictLoading, setDictLoading] = useState(false);
  const [favorite, setFavorite] = useState(false);

  // Session accumulators
  const [session, setSession] = useState<Omit<SessionResult, 'subject' | 'mode'> | null>(null);
  const [finished, setFinished] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const mistakesRef = useRef<string[]>([]);

  /** Build the queue once on mount (and when subject/batch change). */
  const buildQueue = useCallback(() => {
    const q = buildSession(entries, (en) => store.get(en), batch);
    setQueue(q);
    setPos(0);
    startTimeRef.current = Date.now();
    mistakesRef.current = [];
    setSession({ total: q.length, learned: 0, correct: 0, wrong: 0, durationMs: 0, mistakes: [] });
    setFinished(false);
  }, [entries, store, batch]);

  useEffect(() => {
    buildQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, batch]);

  /** (Re)build 4 options for the current word + mode. */
  const rebuildOptions = useCallback(
    (entry: VocabEntry, m: QuizMode) => {
      setOptions(buildOptions(entry, pool, m));
      setWrongPicks(new Set());
      setAnsweredCorrect(false);
      setAnsweredWrong(false);
      setAnyWrong(false);
    },
    [pool]
  );

  useEffect(() => {
    if (queue.length > 0) rebuildOptions(queue[Math.min(pos, queue.length - 1)], mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, pos]);

  const current = queue.length > 0 ? queue[Math.min(pos, queue.length - 1)] : undefined;

  const handleModeChange = (_e: ReactMouseEvent<HTMLElement>, next: QuizMode | null) => {
    if (next == null || !current || answeredCorrect || answeredWrong) return;
    setMode(next);
    rebuildOptions(current, next);
  };

  const handlePick = (index: number) => {
    if (!current || answeredCorrect || answeredWrong) return;
    const opt = options[index];
    if (!opt) return;

    if (opt.isCorrect) {
      // Correct → green, 但不自动弹出讲解；页面下方显示「查看知识点」按钮，用户点击后再看。
      setAnsweredCorrect(true);
      const st = store.ensure(current);
      const updated = applyResult(st, !anyWrong);
      store.upsert(updated);
      // 匿名统计：每答对一个词上报一次 vocab_studied（仅用户已同意）
      track('vocab_studied', { subject });

      setSession((s) =>
        s
          ? {
              ...s,
              learned: s.learned + 1,
              correct: s.correct + (anyWrong ? 0 : 1),
              wrong: s.wrong + (anyWrong ? 1 : 0),
            }
          : s
      );
    } else {
      // Wrong → 锁定错误选项红色 + 高亮正确项 + 直接弹出解析讲解。
      setWrongPicks((prev) => new Set(prev).add(index));
      setAnsweredWrong(true);
      setAnyWrong(true);
      const st = store.ensure(current);
      store.upsert(applyWrongClick(st));
      if (!mistakesRef.current.includes(current.en)) mistakesRef.current.push(current.en);
      openDict(current, st);
    }
  };

  const openDict = (entry: VocabEntry, st: ReturnType<VocabStore['ensure']>) => {
    setFavorite(!!st.favorite);
    setShowDict(true);
    setDictLoading(true);
    setDict(null);
    fetchDict(entry.en)
      .then((d) => setDict(d ?? null))
      .finally(() => setDictLoading(false));
  };

  const goNext = () => {
    setShowDict(false);
    const nextPos = pos + 1;
    if (nextPos >= queue.length) {
      // Round complete → show session report.
      const dur = Date.now() - startTimeRef.current;
      setSession((s) => (s ? { ...s, durationMs: dur, mistakes: mistakesRef.current.slice() } : s));
      setFinished(true);
      return;
    }
    setPos(nextPos);
  };

  const restart = () => {
    buildQueue();
  };

  if (!current && !finished) {
    return (
      <Container maxWidth="sm" sx={{ py: 6, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          本学科暂无可背单词
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
          词表为空或已全部复习完毕，去主页换个学科试试。
        </Typography>
        <Button variant="contained" color="primary" sx={{ mt: 3 }} onClick={onExit}>
          返回
        </Button>
      </Container>
    );
  }

  const revealed = answeredCorrect || answeredWrong;
  const progressValue = queue.length === 0 ? 0 : ((pos + (revealed ? 1 : 0)) / queue.length) * 100;
  const prompt = mode === 'cn2en' ? current?.cn : current?.en;

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      {/* Top bar */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <IconButton onClick={onExit} aria-label="返回">
          <ArrowBackIcon />
        </IconButton>
        <Box sx={{ flexGrow: 1 }}>
          <ToggleButtonGroup
            size="small"
            value={mode}
            exclusive
            onChange={handleModeChange}
            sx={{ bgcolor: 'background.paper', borderRadius: 4, border: '1px solid', borderColor: 'divider' }}
          >
            <ToggleButton value="cn2en" sx={{ borderRadius: 4, px: 2, textTransform: 'none', fontWeight: 700 }}>
              中→英
            </ToggleButton>
            <ToggleButton value="en2cn" sx={{ borderRadius: 4, px: 2, textTransform: 'none', fontWeight: 700 }}>
              英→中
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
          {Math.min(pos + 1, queue.length)} / {queue.length}
        </Typography>
      </Stack>

      <LinearProgress variant="determinate" value={progressValue} sx={{ height: 6, borderRadius: 4, mb: 3 }} />

      {/* Prompt */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 4 },
          borderRadius: 4,
          border: '2px solid',
          borderColor: 'primary.main',
          textAlign: 'center',
          mb: 3,
        }}
      >
        <Typography variant="overline" sx={{ color: 'primary.main', fontWeight: 700 }}>
          {mode === 'cn2en' ? '选出正确英文' : '选出正确中文'}
        </Typography>
        <Typography
          variant="h4"
          sx={{ fontWeight: 800, mt: 1, wordBreak: 'break-word', fontSize: { xs: 26, sm: 32 } }}
        >
          {prompt}
        </Typography>
      </Paper>

      {/* 4 options */}
      <Stack spacing={1.5}>
        {options.map((opt, i) => {
          const isWrongPick = wrongPicks.has(i);
          // 答对或答错都会揭示正确答案（绿色高亮）
          const isCorrectReveal = revealed && opt.isCorrect;
          let sx: object = {
            justifyContent: 'flex-start',
            textAlign: 'left',
            fontWeight: 700,
            py: 1.6,
            borderRadius: 4,
            textTransform: 'none',
          };
          let color: 'primary' | 'error' | 'success' = 'primary';
          let variant: 'contained' | 'outlined' = 'outlined';
          if (isCorrectReveal) {
            variant = 'contained';
            color = 'success';
            sx = { ...sx, bgcolor: GREEN, color: '#fff', borderColor: GREEN };
          } else if (isWrongPick) {
            variant = 'outlined';
            sx = { ...sx, bgcolor: PINK_BG, color: PINK_FG, borderColor: PINK_FG };
          }
          return (
            <Button
              key={`${opt.text}-${i}`}
              fullWidth
              variant={variant}
              color={color}
              disabled={revealed || isWrongPick}
              onClick={() => handlePick(i)}
              sx={sx}
              startIcon={
                isCorrectReveal ? (
                  <CheckCircleIcon />
                ) : isWrongPick ? (
                  <CancelIcon />
                ) : (
                  <Box
                    component="span"
                    sx={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      border: '2px solid',
                      borderColor: isWrongPick ? PINK_FG : 'primary.main',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 14,
                      fontWeight: 800,
                      color: isWrongPick ? PINK_FG : 'primary.main',
                    }}
                  >
                    {String.fromCharCode(65 + i)}
                  </Box>
                )
              }
            >
              {opt.text}
            </Button>
          );
        })}
      </Stack>

      {revealed && (
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            textAlign: 'center',
            mt: 2,
            color: answeredCorrect ? GREEN : PINK_FG,
            fontWeight: 700,
          }}
        >
          {answeredCorrect ? '答对了！' : '答错了，已为你展示正确答案与解析'}
        </Typography>
      )}

      {/* 答对：不自动弹讲解，页面下方提供「查看知识点」，用户点按后再显示 */}
      {answeredCorrect && (
        <Stack direction="row" spacing={1.5} sx={{ mt: 1.5 }}>
          <Button
            fullWidth
            variant="outlined"
            color="primary"
            startIcon={<MenuBookIcon />}
            onClick={() => {
              if (!current) return;
              openDict(current, store.ensure(current));
            }}
          >
            查看知识点
          </Button>
          <Button fullWidth variant="contained" color="primary" onClick={goNext}>
            下一个 →
          </Button>
        </Stack>
      )}

      {/* Dictionary modal */}
      <Modal open={showDict} onClose={goNext} aria-label="词典详情">
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '94%', sm: 480 },
            maxHeight: '90vh',
            overflowY: 'auto',
            outline: 'none',
          }}
        >
          {current && (
            <Paper sx={{ p: 3, borderRadius: 4 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  {current.en}
                </Typography>
                <Tooltip title={favorite ? '取消收藏' : '加入生词本'}>
                  <IconButton
                    onClick={() => {
                      const st = store.ensure(current);
                      const next = { ...st, favorite: !favorite };
                      store.upsert(next);
                      setFavorite(!favorite);
                    }}
                    color={favorite ? 'secondary' : 'default'}
                  >
                    {favorite ? <StarIcon /> : <StarBorderIcon />}
                  </IconButton>
                </Tooltip>
              </Stack>

              {/* phonetics + speak */}
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5, flexWrap: 'wrap', gap: 1 }}>
                {dict?.phonetic && (
                  <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                    /{dict.phonetic}/
                  </Typography>
                )}
                <Tooltip title="朗读">
                  <IconButton size="small" onClick={() => speak(current.en)} sx={{ color: 'primary.main' }}>
                    <VolumeUpIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                {dict?.pos && (
                  <Chip label={dict.pos} size="small" sx={{ bgcolor: 'primary.light', color: 'primary.dark', fontWeight: 700 }} />
                )}
              </Stack>

              <Typography variant="h6" sx={{ fontWeight: 800, mt: 1.5 }}>
                {current.cn}
              </Typography>

              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                {dict?.def ?? current.def}
              </Typography>

              {(current.example || dict?.example) && (
                <Typography
                  variant="body2"
                  sx={{ color: 'text.secondary', fontStyle: 'italic', mt: 1, wordBreak: 'break-word' }}
                >
                  “{dict?.example ?? current.example}”
                </Typography>
              )}

              {/* Etymology */}
              <Typography variant="overline" sx={{ color: 'text.disabled', fontWeight: 700, display: 'block', mt: 2 }}>
                词根词缀
              </Typography>
              <EtymologyCard word={current.en} />

              <Button fullWidth variant="contained" color="primary" sx={{ mt: 2 }} onClick={goNext}>
                {pos + 1 >= queue.length ? '完成本轮' : '下一个 →'}
              </Button>
            </Paper>
          )}
        </Box>
      </Modal>

      {/* Session report */}
      <SessionReportModal
        open={finished}
        result={
          session
            ? { ...session, subject, mode, mistakes: mistakesRef.current.slice() }
            : null
        }
        onClose={onExit}
        onRestart={restart}
      />
    </Container>
  );
}
