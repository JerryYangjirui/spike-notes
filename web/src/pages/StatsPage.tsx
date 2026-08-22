import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Container,
  Paper,
  Stack,
  Typography,
  CircularProgress,
} from '@mui/material';
import { ANALYTICS_READ_API } from '../lib/analytics';

interface AnalyticsAgg {
  totalPageviews: number;
  totalStudied: number;
  bySubject: { math: number; physics: number; chem: number };
  last30d: { date: string; count: number }[];
}

const SUBJECT_META: { key: keyof AnalyticsAgg['bySubject']; label: string; color: string }[] = [
  { key: 'math', label: '数学 Mathematics', color: '#6D58FF' },
  { key: 'physics', label: '物理 Physics', color: '#2D9CDB' },
  { key: 'chem', label: '化学 Chemistry', color: '#EB5757' },
];

const BRAND = '#6D58FF';

// —— 内联 SVG 工具（不引依赖） ——

function pointOnCircle(cx: number, cy: number, r: number, angleDeg: number) {
  const a = (angleDeg * Math.PI) / 180; // 0° = 正上方，顺时针
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

function slicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = pointOnCircle(cx, cy, r, startDeg);
  const end = pointOnCircle(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

function PieChart({ data }: { data: AnalyticsAgg['bySubject'] }) {
  const total = data.math + data.physics + data.chem;
  const size = 200;
  const c = size / 2;
  const r = 90;

  if (total === 0) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={c} cy={c} r={r} fill="#EEE9FF" />
          <text x={c} y={c + 5} textAnchor="middle" fontSize="13" fill="#9A8CFF">
            暂无数据
          </text>
        </svg>
      </Box>
    );
  }

  let cursor = 0;
  const slices = SUBJECT_META.map((s) => {
    const value = data[s.key];
    const frac = value / total;
    const start = cursor * 360;
    const end = (cursor + frac) * 360;
    cursor += frac;
    return { ...s, value, path: slicePath(c, c, r, start, Math.max(end, start + 0.01)) };
  });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {slices.map((s) => (
          <path key={s.key} d={s.path} fill={s.color}>
            <title>{`${s.label}: ${s.value}`}</title>
          </path>
        ))}
        <circle cx={c} cy={c} r={42} fill="#FFFDF7" />
        <text x={c} y={c - 4} textAnchor="middle" fontSize="22" fontWeight="800" fill={BRAND}>
          {total}
        </text>
        <text x={c} y={c + 16} textAnchor="middle" fontSize="11" fill="#9A8CFF">
          总学习事件
        </text>
      </svg>
      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', justifyContent: 'center', gap: 1 }}>
        {SUBJECT_META.map((s) => (
          <Stack key={s.key} direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 12, height: 12, borderRadius: '4px', bgcolor: s.color }} />
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {s.label} · {data[s.key]}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

function LineChart({ data }: { data: AnalyticsAgg['last30d'] }) {
  const W = 640;
  const H = 200;
  const padX = 36;
  const padY = 24;
  const max = Math.max(1, ...data.map((d) => d.count));
  const innerW = W - padX * 2;
  const innerH = H - padY * 2;

  const points = data.map((d, i) => {
    const x = padX + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = padY + innerH - (d.count / max) * innerH;
    return { x, y, d };
  });

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area =
    points.length > 0
      ? `${path} L ${points[points.length - 1].x.toFixed(1)} ${padY + innerH} L ${points[0].x.toFixed(1)} ${padY + innerH} Z`
      : '';

  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="spikeArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={BRAND} stopOpacity="0.25" />
            <stop offset="100%" stopColor={BRAND} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* 网格线 */}
        {[0, 0.5, 1].map((t) => {
          const y = padY + innerH - t * innerH;
          return (
            <line key={t} x1={padX} y1={y} x2={W - padX} y2={y} stroke="#ECE9FF" strokeWidth="1" />
          );
        })}
        {area && <path d={area} fill="url(#spikeArea)" />}
        <path d={path} fill="none" stroke={BRAND} strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, i) =>
          i % 5 === 0 || i === points.length - 1 ? (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="3" fill={BRAND} />
              <text x={p.x} y={H - 6} textAnchor="middle" fontSize="9" fill="#9A8CFF">
                {p.d.date.slice(5)}
              </text>
            </g>
          ) : null
        )}
      </svg>
    </Box>
  );
}

function StatCard({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: '1 1 200px',
        p: 3,
        borderRadius: '4px',
        border: '1px solid',
        borderColor: 'divider',
        textAlign: 'center',
      }}
    >
      <Typography variant="h3" sx={{ fontWeight: 800, color: BRAND }}>
        {value}
      </Typography>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 0.5 }}>
        {label}
      </Typography>
      {sub && (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {sub}
        </Typography>
      )}
    </Paper>
  );
}

/**
 * 公开数据看板 /stats：展示真实匿名学习聚合数据。
 * 数据由 GET <base>/stats 现算，绝不编造。
 *
 * 访问保护（可选）：若 Worker 部署时配置了 SPIKE_STATS_USERNAME/PASSWORD，
 * 则读端点需 HTTP Basic Auth。纯前端 fetch 无法自动弹系统密码框，因此这里
 * 提供一个密码输入框（用户名固定 admin）。未开启 Auth 时无需密码即可直接看。
 */
const STATS_USER = 'admin';
const PWD_KEY = 'spike_stats_pwd';

export default function StatsPage() {
  const [data, setData] = useState<AnalyticsAgg | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [needAuth, setNeedAuth] = useState(false);
  const [pwdInput, setPwdInput] = useState('');
  const [pwd, setPwd] = useState<string>(() => sessionStorage.getItem(PWD_KEY) || '');

  const load = useCallback((password: string) => {
    setLoading(true);
    setError(false);
    const headers: Record<string, string> = {};
    if (password) {
      headers['Authorization'] = 'Basic ' + btoa(`${STATS_USER}:${password}`);
    }
    let alive = true;
    fetch(ANALYTICS_READ_API, { headers })
      .then((r) => {
        if (r.status === 401) {
          setNeedAuth(true);
          return null;
        }
        if (!r.ok) return Promise.reject(new Error('bad status'));
        return r.json();
      })
      .then((d: AnalyticsAgg | null) => {
        if (alive && d) {
          setData(d);
          setNeedAuth(false);
        }
      })
      .catch(() => {
        if (alive) setError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    load(pwd);
  }, [load, pwd]);

  const unlock = () => {
    sessionStorage.setItem(PWD_KEY, pwdInput);
    setPwd(pwdInput);
  };

  const totalBySubject = useMemo(
    () => (data ? data.bySubject.math + data.bySubject.physics + data.bySubject.chem : 0),
    [data]
  );

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: BRAND }}>
          学习数据看板 · Stats
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          真实、匿名的 SpikeNotes 学习统计 —— 仅聚合，不含任何个人信息。
        </Typography>
      </Box>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress sx={{ color: BRAND }} />
        </Box>
      )}

      {needAuth && !loading && (
        <Paper
          elevation={0}
          sx={{ p: 4, textAlign: 'center', border: '1px solid', borderColor: 'divider', maxWidth: 420, mx: 'auto' }}
        >
          <Typography sx={{ fontWeight: 700, mb: 1 }}>需要访问密码</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            该看板已启用保护。用户名固定为 <code>admin</code>，请输入你部署时设置的统计密码。
          </Typography>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
            <input
              type="password"
              value={pwdInput}
              onChange={(e) => setPwdInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') unlock();
              }}
              placeholder="统计密码"
              style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #ccc', fontSize: 14 }}
            />
            <button
              onClick={unlock}
              style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: BRAND, color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              查看
            </button>
          </Stack>
        </Paper>
      )}

      {error && !loading && !needAuth && (
        <Paper
          elevation={0}
          sx={{ p: 4, textAlign: 'center', border: '1px dashed', borderColor: 'divider' }}
        >
          <Typography color="text.secondary">
            暂时无法读取统计数据（可能后端未部署或未配置 Serverless）。
          </Typography>
        </Paper>
      )}

      {data && !loading && (
        <>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 4, flexWrap: 'wrap' }}>
            <StatCard label="累计学习事件" value={totalBySubject} sub="按学科拆分见下图" />
            <StatCard label="总背词数" value={data.totalStudied} sub="vocab_studied 累计" />
            <StatCard label="累计访问" value={data.totalPageviews} sub="pageview 累计" />
          </Stack>

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ mb: 4 }}>
            <Paper elevation={0} sx={{ flex: 1, p: 3, borderRadius: '4px', border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 2 }}>
                学科分布
              </Typography>
              <PieChart data={data.bySubject} />
            </Paper>

            <Paper elevation={0} sx={{ flex: 2, p: 3, borderRadius: '4px', border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 2 }}>
                近 30 天趋势
              </Typography>
              <LineChart data={data.last30d} />
            </Paper>
          </Stack>

          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
            * 真实匿名聚合：页面访问 pageview 等事件去标识化后写入 Cloudflare D1，仅用于产品统计。
          </Typography>
        </>
      )}
    </Container>
  );
}
