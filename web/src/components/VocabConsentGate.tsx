import { useState, type ReactNode } from 'react';
import { Box, Button, Container, Paper, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useConsent, setConsent, ConsentDialog } from './CookieConsent';

/**
 * 「尖峰词汇」功能门控：
 * - 已同意 (granted) → 正常渲染子页面；
 * - 已拒绝 (denied)  → 显示拦截页 + 「重新考虑」重新弹窗；
 * - 尚未决定 (null)  → 拦截，提示在进站弹窗中完成选择（全局 CookieConsent 已弹出）。
 * 知识点浏览 (/、/subject/*、/practice 等) 完全不受同意状态影响。
 */
export default function VocabConsentGate({ children }: { children: ReactNode }) {
  const consent = useConsent();
  const [dialogOpen, setDialogOpen] = useState(false);

  const accept = () => {
    setConsent('granted');
    setDialogOpen(false);
  };
  const deny = () => {
    setConsent('denied');
    setDialogOpen(false);
  };

  if (consent === 'granted') {
    return <>{children}</>;
  }

  const isDenied = consent === 'denied';

  return (
    <Container maxWidth="sm" sx={{ py: 10 }}>
      <Paper sx={{ p: 4, borderRadius: 4, textAlign: 'center' }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
          需要使用「尖峰词汇」
        </Typography>
        <Typography variant="body1" sx={{ mt: 1.5, color: 'text.secondary', lineHeight: 1.7 }}>
          开启匿名统计后，才能使用「尖峰词汇」背单词功能。我们仅记录匿名聚合数据，不收集任何个人信息。
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', mt: 3, flexWrap: 'wrap' }}>
          <Button component={RouterLink} to="/privacy" variant="outlined" size="large">
            查看隐私政策
          </Button>
          {isDenied && (
            <Button variant="contained" size="large" onClick={() => setDialogOpen(true)}>
              重新考虑
            </Button>
          )}
        </Box>
        {!isDenied && (
          <Typography variant="caption" sx={{ display: 'block', mt: 2, color: 'text.secondary' }}>
            请在上方弹窗中完成选择后继续。
          </Typography>
        )}
      </Paper>
      <ConsentDialog open={dialogOpen} onAccept={accept} onDeny={deny} />
    </Container>
  );
}
