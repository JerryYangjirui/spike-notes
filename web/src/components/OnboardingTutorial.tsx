import { useEffect, useState, ReactNode } from 'react';
import { Dialog, DialogContent, Box, Typography, Button, IconButton } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import SpellcheckIcon from '@mui/icons-material/Spellcheck';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import CloseIcon from '@mui/icons-material/Close';
import SpikeAvatar from './common/SpikeAvatar';

const SEEN_KEY = 'spike_onboard_seen';

/** 手动打开新手教程（供 Navbar 按钮等任意入口调用）。 */
export function openTutorial() {
  window.dispatchEvent(new CustomEvent('spike:open-tutorial'));
}

type Step = { icon: ReactNode; color: string; title: string; body: string };

const STEPS: Step[] = [
  {
    icon: <MenuBookIcon sx={{ fontSize: 46 }} />,
    color: 'primary.main',
    title: '查资料',
    body: '顶部点「开始学习」选学科（数学 / 物理 / 化学）。每个知识点都有官方定义、国内对照、考点、例题和易错点，函数图像、实验仿真直接嵌在页面里，不用跳走。',
  },
  {
    icon: <SpellcheckIcon sx={{ fontSize: 46 }} />,
    color: '#FF7A3D',
    title: '背单词',
    body: '「背单词」页中英互译刷词：答对不打断、答错自动弹解析，词根词缀帮你记；生词和错词自动进错词本，可导出 PDF 复习。',
  },
  {
    icon: <SmartToyIcon sx={{ fontSize: 46 }} />,
    color: '#1D9E75',
    title: 'Spike 助教',
    body: '随时找 Spike（那只斗牛梗）问定义、难题、易错点，他会用 Tom & Jerry 小剧场讲题；页面里的实验仿真也能直接动手玩。',
  },
];

/** 新手引导：首次访问自动弹出，可跳过；右上角「教程」可随时重看。 */
export default function OnboardingTutorial() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const onOpen = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener('spike:open-tutorial', onOpen);
    if (!localStorage.getItem(SEEN_KEY)) {
      // 首次访问：延迟片刻弹出，让页面先渲染
      const t = setTimeout(() => setOpen(true), 700);
      return () => {
        clearTimeout(t);
        window.removeEventListener('spike:open-tutorial', onOpen);
      };
    }
    return () => window.removeEventListener('spike:open-tutorial', onOpen);
  }, []);

  const close = () => {
    setOpen(false);
    localStorage.setItem(SEEN_KEY, '1'); // 看过/跳过都不再自动弹
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <DialogContent sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <SpikeAvatar size={44} />
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: 18, lineHeight: 1.2 }}>
                欢迎来到 SpikeNotes
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                三步带你上手 · 之后可随时从右上角「教程」重新打开
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={close} size="small" aria-label="关闭">
            <CloseIcon />
          </IconButton>
        </Box>

        {/* 步骤指示点 */}
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', my: 2.5 }}>
          {STEPS.map((_, i) => (
            <Box
              key={i}
              sx={{
                width: i === step ? 22 : 8,
                height: 8,
                borderRadius: 4,
                bgcolor: i === step ? 'primary.main' : 'rgba(31,26,46,0.15)',
                transition: 'width .2s',
              }}
            />
          ))}
        </Box>

        {/* 步骤内容 */}
        <Box sx={{ textAlign: 'center', py: 1.5, minHeight: 195 }}>
          <Box sx={{ color: STEPS[step].color, mb: 1.5 }}>{STEPS[step].icon}</Box>
          <Typography sx={{ fontWeight: 800, fontSize: 20, mb: 1 }}>
            {STEPS[step].title}
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: 'text.secondary', lineHeight: 1.8, maxWidth: 430, mx: 'auto' }}
          >
            {STEPS[step].body}
          </Typography>
        </Box>

        {/* 底部操作 */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
          <Button onClick={close} sx={{ color: 'text.secondary' }}>
            跳过
          </Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {step > 0 && (
              <Button onClick={() => setStep(step - 1)} sx={{ color: 'text.secondary' }}>
                上一步
              </Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button variant="contained" onClick={() => setStep(step + 1)}>
                下一步
              </Button>
            ) : (
              <Button variant="contained" onClick={close}>
                开始使用
              </Button>
            )}
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
