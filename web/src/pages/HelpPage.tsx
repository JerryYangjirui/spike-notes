import { useState, FormEvent } from 'react';
import {
  Container,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  TextField,
  Paper,
  Snackbar,
  Alert,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SectionHeading from '../components/common/SectionHeading';
import PillButton from '../components/common/PillButton';

const SPIKE_API = ((import.meta as any).env?.VITE_SPIKE_API_URL || '/api/spike').replace(/\/$/, '');

const FAQS = [
  { q: 'SpikeNotes 是免费使用的吗？', a: '本期为静态官网 Demo，所有知识点与对照内容均可免费浏览。' },
  { q: '国内对照和 IGCSE 定义有什么区别？', a: 'IGCSE 定义按 CAIE 考纲表述，国内对照标注对应人教版章节，帮你用熟悉框架理解国际概念。' },
  { q: '实验仿真需要安装插件吗？', a: '不需要。PhET 等仿真以 iframe 直接嵌入，进入视口自动加载；加载失败会提供外链按钮。' },
  { q: '后续会支持 A-level / IBDP / AP 吗？', a: '已在课程体系页预留入口，更多体系正在筹备中，敬请期待。' },
];

/** Help / contact page: FAQ accordion + real contact form (Worker /feedback → KV + 企业微信推送). */
export default function HelpPage() {
  const [form, setForm] = useState({ name: '', contact: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [snack, setSnack] = useState<{
    open: boolean;
    kind: 'success' | 'error';
    text: string;
  }>({ open: false, kind: 'success', text: '' });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${SPIKE_API}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setSnack({ open: true, kind: 'success', text: '已收到你的留言，Spike 会尽快回复！' });
        setForm({ name: '', contact: '', message: '' });
      } else if (res.status === 429) {
        setSnack({ open: true, kind: 'error', text: '留言太频繁啦，请 5 分钟后再试。' });
      } else {
        setSnack({ open: true, kind: 'error', text: '提交失败，请稍后再试。' });
      }
    } catch {
      setSnack({ open: true, kind: 'error', text: '网络开小差了，请稍后再试。' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <SectionHeading title="客服帮助" subtitle="常见问题 + 联系我们" />

      <Box sx={{ mb: 4 }}>
        {FAQS.map((f, i) => (
          <Accordion
            key={i}
            elevation={0}
            sx={{
              bgcolor: 'background.paper',
              border: '1px solid rgba(31,26,46,0.08)',
              mb: 1,
              borderRadius: 4,
              '&:before': { display: 'none' },
            }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography sx={{ fontWeight: 700 }}>{f.q}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {f.a}
              </Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>

      <Paper
        elevation={0}
        sx={{ p: 3, borderRadius: 4, border: '1px solid rgba(31,26,46,0.08)' }}
      >
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
          给我们留言
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          留下你的问题或建议，站长会通过你留下的联系方式回复你。
        </Typography>
        <Box
          component="form"
          onSubmit={submit}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <TextField
            label="称呼"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            inputProps={{ maxLength: 40 }}
          />
          <TextField
            label="联系方式（邮箱或微信号）"
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            placeholder="邮箱或微信号，方便站长回复你"
            inputProps={{ maxLength: 120 }}
          />
          <TextField
            label="想说的话"
            multiline
            minRows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
            inputProps={{ maxLength: 2000 }}
          />
          <Box>
            <PillButton type="submit" disabled={submitting}>
              {submitting ? '提交中…' : '提交'}
            </PillButton>
          </Box>
        </Box>
      </Paper>

      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snack.kind} variant="filled" sx={{ width: '100%' }}>
          {snack.text}
        </Alert>
      </Snackbar>
    </Container>
  );
}
