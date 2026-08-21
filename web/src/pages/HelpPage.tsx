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
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SectionHeading from '../components/common/SectionHeading';
import PillButton from '../components/common/PillButton';

const FAQS = [
  { q: 'SpikeNotes 是免费使用的吗？', a: '本期为静态官网 Demo，所有知识点与对照内容均可免费浏览。' },
  { q: '国内对照和 IGCSE 定义有什么区别？', a: 'IGCSE 定义按 CAIE 考纲表述，国内对照标注对应人教版章节，帮你用熟悉框架理解国际概念。' },
  { q: '实验仿真需要安装插件吗？', a: '不需要。PhET 等仿真以 iframe 直接嵌入，进入视口自动加载；加载失败会提供外链按钮。' },
  { q: '后续会支持 A-level / IBDP / AP 吗？', a: '已在课程体系页预留入口，更多体系正在筹备中，敬请期待。' },
];

/** Help / contact page: FAQ accordion + static contact form. */
export default function HelpPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [open, setOpen] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setOpen(true);
    setForm({ name: '', email: '', message: '' });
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
          />
          <TextField
            label="邮箱"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <TextField
            label="想说的话"
            multiline
            minRows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
          />
          <Box>
            <PillButton type="submit">提交</PillButton>
          </Box>
        </Box>
      </Paper>

      <Snackbar
        open={open}
        autoHideDuration={3000}
        onClose={() => setOpen(false)}
        message="已收到你的留言，Spike 会尽快回复！"
      />
    </Container>
  );
}
