import { Box, Container, Typography, Grid } from '@mui/material';
import PillButton from '../common/PillButton';
import SpikeAvatar from '../common/SpikeAvatar';
import { BRAND } from '../../theme/brand';
import chaseUrl from '../../assets/tomjerry-chase.svg';

/** Marketing hero: tagline + double CTA + Spike illustration with floating formulas. */
export default function Hero() {
  return (
    <Box sx={{ position: 'relative', overflow: 'hidden', bgcolor: 'background.default', py: { xs: 6, md: 10 } }}>
      <Box
        className="floaty"
        sx={{
          position: 'absolute',
          top: 40,
          right: '12%',
          fontWeight: 800,
          fontSize: 30,
          color: 'primary.main',
          opacity: 0.22,
        }}
      >
        E=mc²
      </Box>
      <Box
        className="floaty"
        sx={{
          position: 'absolute',
          bottom: 64,
          left: '6%',
          fontWeight: 800,
          fontSize: 26,
          color: 'secondary.main',
          opacity: 0.3,
          animationDelay: '1.5s',
        }}
      >
        π
      </Box>

      <Container maxWidth="lg">
        <Grid container spacing={4} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography variant="h2" sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1.2 }}>
              {BRAND.tagline}
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 700, mt: 1.5 }}>
              {BRAND.nameEn} {BRAND.nameZh}
            </Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', mt: 2, maxWidth: 480 }}>
              国际课程学习平台。IGCSE 数学 / 物理 / 化学，IGCSE 定义 ⇄ 国内对照一键切换，知识点直接挂载可交互实验。
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
              <PillButton to="/subject/0580" size="large">
                开始学习
              </PillButton>
              <PillButton to="/courses" size="large" variant="outlined" color="primary">
                了解课程
              </PillButton>
            </Box>
          </Grid>

          <Grid item xs={12} md={6} sx={{ textAlign: 'center' }}>
            <Box sx={{ position: 'relative', display: 'inline-block', width: '100%', maxWidth: 420 }}>
              {/* Tom & Jerry chase scene — original cartoon */}
              <Box
                component="img"
                src={chaseUrl}
                alt="Tom 追 Jerry 卡通场景"
                sx={{
                  width: '100%',
                  height: 'auto',
                  borderRadius: 4,
                  bgcolor: 'rgba(109,88,255,0.06)',
                  p: 2,
                }}
              />
              {/* Spike badge overlapping the scene */}
              <Box
                sx={{
                  position: 'absolute',
                  right: -6,
                  bottom: -18,
                  bgcolor: 'background.paper',
                  borderRadius: '50%',
                  boxShadow: '0 6px 18px rgba(31,26,46,0.18)',
                  p: 0.5,
                }}
              >
                <SpikeAvatar size={84} />
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
