import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  IconButton,
  Fab,
  CircularProgress,
  Chip,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import SpikeAvatar from './common/SpikeAvatar';
import { spikeMockReply, type SpikeMsg } from '../config/spikePersona';

const SYLLABUS_TO_SUBJECT: Record<string, string> = {
  '0580': 'Mathematics',
  '0625': 'Physics',
  '0620': 'Chemistry',
};

function detectSubject(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const m = window.location.pathname.match(/\/subject\/(\d{4})/);
  return m ? SYLLABUS_TO_SUBJECT[m[1]] : undefined;
}

const GREETING: SpikeMsg = {
  role: 'assistant',
  content:
    '汪！我是 Spike，你的 IGCSE AI 助教 🐶\n数学 / 物理 / 化学有搞不懂的，直接问我。例子：「速度怎么算？」「摩尔质量是什么？」「酸碱中和滴定易错点」',
};

const QUICK_REPLIES = ['速度怎么算？', '摩尔质量是什么？', '酸碱中和易错点', '重力加速度 g 取多少？'];

export default function SpikeChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<SpikeMsg[]>([GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  /** Status of the /api/spike backend — drives header badge. null = unprobed. */
  const [backend, setBackend] = useState<
    | { mode: 'llm'; provider: string }
    | { mode: 'dify'; provider: string }
    | { mode: 'mock'; provider: string }
    | { mode: 'unreachable'; provider: null }
    | null
  >(null);
  /** Dify conversation id (multi-turn). Starts empty, filled after first reply. */
  const [convId, setConvId] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  // 浏览器本地匿名标识（不收集 PII，仅用于 Dify 多轮上下文）。
  function getAnonymousUid(): string {
    if (typeof window === 'undefined') return 'spike-anon';
    const KEY = 'spike_anon_uid';
    let v = window.localStorage.getItem(KEY);
    if (!v) {
      v = (crypto as Crypto & { randomUUID?: () => string }).randomUUID
        ? (crypto as Crypto & { randomUUID: () => string }).randomUUID()
        : 'uid-' + Math.random().toString(36).slice(2);
      window.localStorage.setItem(KEY, v);
    }
    return v;
  }

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  /** Probe backend status once when the panel first opens. */
  useEffect(() => {
    if (!open || backend !== null) return;
    (async () => {
      try {
        const res = await fetch('/api/spike', { method: 'GET' });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = await res.json();
        setBackend({ mode: data.mode, provider: data.provider });
        setDemoMode(data.mode === 'mock');
      } catch {
        setBackend({ mode: 'unreachable', provider: null });
        setDemoMode(true);
      }
    })();
  }, [open, backend]);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    const next: SpikeMsg[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setLoading(true);

    const history = next.filter((m) => m.role === 'user' || m.content !== GREETING.content);
    const subject = detectSubject();

    try {
      const res = await fetch('/api/spike', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          subject,
          history,
          userId: getAnonymousUid(),
          conversationId: convId,
        }),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data = await res.json();
      setDemoMode(data.mode === 'mock');
      if (data.conversationId) setConvId(data.conversationId);
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
    } catch {
      // 本地预览无后端 / 网络失败 → 客户端离线 mock
      const reply = await spikeMockReply(text, subject);
      setDemoMode(true);
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* 浮动按钮 */}
      <Fab
        color="primary"
        aria-label="打开 Spike AI 助教"
        onClick={() => setOpen((o) => !o)}
        sx={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1300, boxShadow: 4 }}
      >
        {open ? <CloseIcon /> : <SpikeAvatar size={40} />}
      </Fab>

      {/* 聊天面板 */}
      {open && (
        <Paper
          elevation={6}
          role="dialog"
          aria-label="Spike AI 助教聊天"
          sx={{
            position: 'fixed',
            bottom: 84,
            right: 20,
            zIndex: 1300,
            width: { xs: 'calc(100vw - 32px)', sm: 360 },
            height: { xs: '70vh', sm: 480 },
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderRadius: 4,
          }}
        >
          {/* 头部 */}
          <Box
            sx={{
              px: 2,
              py: 1.25,
              bgcolor: 'primary.main',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <SpikeAvatar size={32} />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                Spike · AI 助教
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.85 }}>
                IGCSE CAIE 2025–2026
              </Typography>
            </Box>
            {backend?.mode === 'dify' && (
              <Chip
                size="small"
                label="Dify · RAG"
                sx={{
                  bgcolor: '#8B5CF6',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 800,
                  height: 20,
                  '& .MuiChip-label': { px: 0.75 },
                }}
              />
            )}
            {backend?.mode === 'llm' && (
              <Chip
                size="small"
                label={`LLM · ${backend.provider}`}
                sx={{
                  bgcolor: '#22C55E',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 800,
                  height: 20,
                  '& .MuiChip-label': { px: 0.75 },
                }}
              />
            )}
            {backend?.mode === 'mock' && (
              <Chip
                size="small"
                label="演示模式"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.22)',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 700,
                  height: 20,
                  '& .MuiChip-label': { px: 0.75 },
                }}
              />
            )}
            {backend?.mode === 'unreachable' && (
              <Chip
                size="small"
                label="离线 Mock"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.22)',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 700,
                  height: 20,
                  '& .MuiChip-label': { px: 0.75 },
                }}
              />
            )}
          </Box>

          {/* 消息区 */}
          <Box
            ref={scrollRef}
            sx={{
              flexGrow: 1,
              overflowY: 'auto',
              px: 1.5,
              pt: 1.5,
              pb: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              bgcolor: 'background.default',
            }}
          >
            {messages.map((m, i) => {
              const isUser = m.role === 'user';
              return (
                <Box
                  key={i}
                  sx={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    display: 'flex',
                    gap: 0.75,
                    flexDirection: isUser ? 'row-reverse' : 'row',
                  }}
                >
                  {!isUser && <SpikeAvatar size={26} sx={{ flexShrink: 0, mt: 0.5 }} />}
                  <Box
                    sx={{
                      whiteSpace: 'pre-wrap',
                      px: 1.25,
                      py: 0.85,
                      borderRadius: 4,
                      fontSize: 13,
                      lineHeight: 1.55,
                      bgcolor: isUser ? 'primary.main' : 'background.paper',
                      color: isUser ? '#fff' : 'text.primary',
                      border: isUser ? 'none' : '1px solid rgba(31,26,46,0.10)',
                    }}
                  >
                    {m.content}
                  </Box>
                </Box>
              );
            })}
            {loading && (
              <Box sx={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                <SpikeAvatar size={26} />
                <CircularProgress size={16} />
                <Typography variant="caption">Spike 正在思考…</Typography>
              </Box>
            )}
          </Box>

          {/* 快捷提问气泡 */}
          {messages.length === 1 && (
            <Box sx={{ px: 1, pt: 0.5, pb: 0.5, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {QUICK_REPLIES.map((q) => (
                <Chip
                  key={q}
                  label={q}
                  size="small"
                  onClick={() => send(q)}
                  sx={{ bgcolor: 'background.paper', border: '1px solid rgba(31,26,46,0.12)' }}
                />
              ))}
            </Box>
          )}

          {/* 输入区 */}
          <Box sx={{ p: 1, borderTop: '1px solid rgba(31,26,46,0.10)', display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="问 Spike 一个问题…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              multiline
              maxRows={3}
            />
            <IconButton color="primary" onClick={() => send()} disabled={loading || !input.trim()} aria-label="发送">
              <SendIcon />
            </IconButton>
          </Box>
        </Paper>
      )}
    </>
  );
}
