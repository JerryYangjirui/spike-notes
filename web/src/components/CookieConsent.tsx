import { useEffect, useState } from 'react';
import { Box, Button, Modal, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const CONSENT_KEY = 'spike_consent';
export const CONSENT_EVENT = 'spike-consent-changed';

export type ConsentValue = 'granted' | 'denied';

/** 读取当前用户的匿名统计同意状态（SSR/无 window 时安全返回 null）。 */
export function getConsent(): ConsentValue | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

/** 是否允许前端向 /api/analytics 发送匿名事件。vocab 页埋点前调用此函数判断。 */
export function shouldTrack(): boolean {
  return getConsent() === 'granted';
}

/** 写入同意选择，并广播变更事件（供 VocabConsentGate 等订阅）。 */
export function setConsent(value: ConsentValue): void {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CONSENT_EVENT));
  }
}

/** 订阅匿名统计同意状态的变化（localStorage 写入或同源 storage 事件）。 */
export function useConsent(): ConsentValue | null {
  const [c, setC] = useState<ConsentValue | null>(() => getConsent());
  useEffect(() => {
    const handler = () => setC(getConsent());
    window.addEventListener(CONSENT_EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(CONSENT_EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  }, []);
  return c;
}

/**
 * 受控的「匿名统计同意」弹窗，满屏覆盖（全屏遮罩 + 居中卡片）。
 * 首次进站与「尖峰词汇」门控重新考虑时复用同一组件。
 */
export function ConsentDialog({
  open,
  onAccept,
  onDeny,
}: {
  open: boolean;
  onAccept: () => void;
  onDeny: () => void;
}) {
  return (
    <Modal open={open} aria-label="匿名统计同意" sx={{ zIndex: 1400 }}>
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'rgba(31,26,46,0.62)',
          p: { xs: 2, sm: 3 },
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 460,
            bgcolor: 'background.paper',
            borderRadius: 4,
            boxShadow: '0 24px 60px rgba(0,0,0,0.30)',
            p: { xs: 3, sm: 4 },
            textAlign: 'center',
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
            欢迎来到尖峰笔记
          </Typography>
          <Typography variant="body1" sx={{ mt: 1.5, color: 'text.primary', lineHeight: 1.7 }}>
            我们希望记录<strong>匿名</strong>使用统计（如访问量、背词总数、学科分布），用于改进产品并展示真实学习数据。
          </Typography>
          <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary', lineHeight: 1.7 }}>
            我们<strong>不收集</strong>任何个人信息（姓名、邮箱、精确 IP、设备 ID）；你可随时在隐私政策页撤回。详见
            <Box component={RouterLink} to="/privacy" sx={{ color: 'primary.main', mx: 0.4 }}>
              隐私政策
            </Box>
            。
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', mt: 3, flexWrap: 'wrap' }}>
            <Button variant="outlined" size="large" onClick={onDeny}>
              拒绝
            </Button>
            <Button variant="contained" size="large" onClick={onAccept}>
              允许匿名统计
            </Button>
          </Box>
        </Box>
      </Box>
    </Modal>
  );
}

/**
 * 首次访问满屏弹窗。仅在用户尚未做出选择（consent === null）时展示，
 * 做出选择后关闭；知识点浏览不受任何影响，仅「尖峰词汇」功能受 VocabConsentGate 门控。
 */
export default function CookieConsent() {
  const consent = useConsent();
  const [open, setOpen] = useState<boolean>(() => consent === null);

  useEffect(() => {
    setOpen(consent === null);
  }, [consent]);

  return (
    <ConsentDialog
      open={open}
      onAccept={() => setConsent('granted')}
      onDeny={() => setConsent('denied')}
    />
  );
}
