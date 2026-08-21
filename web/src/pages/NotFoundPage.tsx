import { Container, Typography } from '@mui/material';
import SpikeAvatar from '../components/common/SpikeAvatar';
import PillButton from '../components/common/PillButton';

/** 404 page with Spike's comic remark. */
export default function NotFoundPage() {
  return (
    <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
      <SpikeAvatar size={96} sx={{ mx: 'auto', mb: 2 }} />
      <Typography variant="h3" sx={{ fontWeight: 800, color: 'primary.main' }}>
        404
      </Typography>
      <Typography variant="h6" sx={{ mt: 1 }}>
        Spike 找了一圈，这页跑没影了
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1, mb: 3 }}>
        也许它藏进了某个知识点里。回首页再找找？
      </Typography>
      <PillButton to="/">回到首页</PillButton>
    </Container>
  );
}
