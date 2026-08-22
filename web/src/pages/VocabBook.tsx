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
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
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

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  );
}

/**
 * 把错词本渲染成真实可打开的 PDF（中文用 html2canvas 走浏览器字体，
 * 避免 jspdf 默认字体不支持中文导致空白）。多页自动分页。
 */
async function exportWrongPdf(rows: VocabState[]): Promise<void> {
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  // 离屏打印容器：用系统 CJK 字体，保证中文被 html2canvas 正确捕获
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'position:fixed;left:-9999px;top:0;width:760px;padding:32px;background:#fff;' +
    'font-family:"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif;color:#1F1A2E;';
  wrap.innerHTML =
    `<div style="font-size:22px;font-weight:800;color:#4F3FD6;">SpikeNotes 错词本</div>` +
    `<div style="font-size:13px;color:#666;margin-top:4px;">尖峰笔记 · 导出日期 ${dateStr} · 共 ${rows.length} 个错词</div>` +
    `<div style="border-top:2px solid #4F3FD6;margin:12px 0 16px;"></div>`;
  rows.forEach((w, i) => {
    const row = document.createElement('div');
    row.style.cssText =
      'display:flex;align-items:baseline;gap:12px;padding:10px 0;border-bottom:1px solid #eee;';
    row.innerHTML =
      `<div style="width:28px;color:#aaa;font-size:13px;">${i + 1}</div>` +
      `<div style="width:200px;font-weight:700;font-size:16px;color:#4F3FD6;">${escapeHtml(w.en)}</div>` +
      `<div style="flex:1;font-size:15px;color:#333;">${escapeHtml(w.cn)}</div>` +
      `<div style="width:60px;text-align:right;font-size:13px;color:#E23B3B;">错 ${w.wrongCount}</div>`;
    wrap.appendChild(row);
  });
  document.body.appendChild(wrap);

  try {
    const canvas = await html2canvas(wrap, { scale: 2, backgroundColor: '#ffffff', logging: false });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgW = pageW;
    const imgH = (canvas.height / canvas.width) * imgW;

    let heightLeft = imgH;
    let position = 0;
    pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
    heightLeft -= pageH;
    while (heightLeft > 0) {
      position = heightLeft - imgH; // 负偏移，裁切到下一页
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
      heightLeft -= pageH;
    }
    pdf.save('spikenotes-wrong-words.pdf');
  } finally {
    document.body.removeChild(wrap);
  }
}

/** Word book: 掌握 / 学习中 / 错词本 (P1). */
export default function VocabBook({ store }: { store: VocabStore }) {
  const [tab, setTab] = useState<BookTab>('learning');
  const [exporting, setExporting] = useState(false);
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

  const exportWrong = async () => {
    setExporting(true);
    try {
      await exportWrongPdf(grouped.wrong);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }} flexWrap="wrap" gap={1}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          单词本
        </Typography>
        {grouped.wrong.length > 0 && (
          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<DownloadIcon />}
            onClick={exportWrong}
            disabled={exporting}
          >
            {exporting ? '生成中…' : '导出 PDF'}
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
