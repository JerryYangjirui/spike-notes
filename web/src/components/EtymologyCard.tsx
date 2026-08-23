import { Box, Chip, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import data from '../data/vocab_etymology.json';

/**
 * 单词的词根词缀拆解卡片。
 *
 * - 数据来源：web/src/data/vocab_etymology.json（由 scripts/sync_etymology_to_web.mjs 从
 *   docs/vocab_etymology_match.json 拍平而来）。本地静态导入，无需网络请求。
 * - 命中：渲染 type + pos + 核心词素 + 含义 + 拆解公式 + 中英文词义。
 * - 未命中：渲染一段轻量提示「词根词缀解析准备中…」，保持位置与节奏感。
 *
 * 设计上替代原 SpikeMnemonic（Tom & Jerry 助记图）。后者因效果不达预期已下线。
 */

interface EtymologyEntry {
  type: string;
  affix: string;
  meaning: string;
  breakdown: string;
  pos: string;
  gloss: string;
  valid: boolean;
  subject?: string;
  cn?: string;
}

type EtymologyData = {
  meta: {
    syncedAt: string;
    filled: number;
    noEtymology: number;
    missing: number;
    subjects: Record<string, number>;
  };
  words: Record<string, EtymologyEntry>;
  noEtymology: string[];
};

const ETYM = data as EtymologyData;

/** 是否为「无单一词根拆解」的词（多词短语/缩写/符号，LLM 判定 valid:false） */
function isNoEtymology(key: string): boolean {
  return Array.isArray(ETYM.noEtymology) && ETYM.noEtymology.includes(key);
}

/** 把拆解公式里的「+」「→」等符号做轻量染色，让记忆点更清晰 */
function highlightBreakdown(text: string) {
  const parts = text.split(/(\s*\+\s*|\s*→\s*)/g);
  return parts.map((p, i) => {
    if (/^\s*\+\s*$/.test(p)) {
      return (
        <Box component="span" key={i} sx={{ color: 'text.disabled', mx: 0.5 }}>
          +
        </Box>
      );
    }
    if (/^\s*→\s*$/.test(p)) {
      return (
        <Box component="span" key={i} sx={{ color: 'primary.main', fontWeight: 800, mx: 0.75 }}>
          →
        </Box>
      );
    }
    return (
      <Box
        component="span"
        key={i}
        sx={{
          color: p.includes('(') ? 'text.primary' : 'secondary.main',
          fontWeight: 700,
        }}
      >
        {p}
      </Box>
    );
  });
}

/** type 字段的颜色（按 词根/前缀/后缀/复合/词基/无 区分） */
function typeColor(t: string): 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'default' {
  switch (t) {
    case '前缀':
      return 'warning';
    case '后缀':
      return 'info';
    case '词根':
      return 'success';
    case '复合':
      return 'secondary';
    case '词基':
      return 'primary';
    default:
      return 'default';
  }
}

export interface EtymologyCardProps {
  word: string;
}

export default function EtymologyCard({ word }: EtymologyCardProps) {
  const key = (word || '').toLowerCase().trim();
  const entry = ETYM.words[key];

  if (!entry) {
    if (isNoEtymology(key)) {
      return (
        <Box
          sx={{
            mt: 0.5,
            px: 1.5,
            py: 1,
            borderRadius: 1.5,
            bgcolor: (t) => alpha(t.palette.grey[500], 0.06),
            border: '1px dashed',
            borderColor: 'divider',
            color: 'text.secondary',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <AccountTreeIcon sx={{ fontSize: 16, opacity: 0.5 }} />
          <span>该词为多词短语 / 缩写 / 符号，无公认单一词根拆解</span>
        </Box>
      );
    }
    return (
      <Box
        sx={{
          mt: 0.5,
          px: 1.5,
          py: 1,
          borderRadius: 1.5,
          bgcolor: (t) => alpha(t.palette.primary.main, 0.04),
          border: '1px dashed',
          borderColor: (t) => alpha(t.palette.primary.main, 0.18),
          color: 'text.secondary',
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <AccountTreeIcon sx={{ fontSize: 16, opacity: 0.6 }} />
        <span>词根词缀解析准备中…（后台补齐中，下次刷新可见）</span>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        mt: 0.5,
        px: 1.5,
        py: 1.25,
        borderRadius: 1.5,
        bgcolor: (t) => alpha(t.palette.primary.main, 0.05),
        border: '1px solid',
        borderColor: (t) => alpha(t.palette.primary.main, 0.18),
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
        <Chip
          size="small"
          label={entry.type}
          color={typeColor(entry.type)}
          sx={{ fontWeight: 700, height: 22 }}
        />
        {entry.pos && (
          <Chip
            size="small"
            variant="outlined"
            label={entry.pos}
            sx={{ fontWeight: 600, height: 22 }}
          />
        )}
        {entry.subject && (
          <Chip
            size="small"
            variant="outlined"
            label={entry.subject}
            sx={{ fontWeight: 600, height: 22, textTransform: 'uppercase', fontSize: 10 }}
          />
        )}
      </Stack>

      {entry.affix && (
        <Typography sx={{ mt: 1, fontWeight: 800, fontSize: 16, color: 'primary.main' }}>
          {entry.affix}
        </Typography>
      )}
      {entry.meaning && (
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
          {entry.meaning}
        </Typography>
      )}

      {entry.breakdown && (
        <Box
          sx={{
            mt: 1.25,
            px: 1.25,
            py: 1,
            borderRadius: 1,
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            fontSize: 14,
            lineHeight: 1.6,
            fontFamily: '"Roboto Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
        >
          {highlightBreakdown(entry.breakdown)}
        </Box>
      )}

      {entry.gloss && (
        <Typography variant="body2" sx={{ mt: 1, color: 'text.primary' }}>
          {entry.gloss}
        </Typography>
      )}
    </Box>
  );
}