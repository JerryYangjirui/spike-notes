import { Box, Chip, Container, Typography } from '@mui/material';
import BoltIcon from '@mui/icons-material/Bolt';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link as RouterLink } from 'react-router-dom';
import SpikeBoneSprint from '../SpikeBoneSprint';

/**
 * Prominent orange-red 尖峰词汇 promo card — the first section right below the
 * Hero on the landing page (PLAN_stage5 §五 #1, decision #4). The warm color
 * deliberately breaks from the purple brand palette to grab attention.
 */
export default function VocabPromo() {
  return (
    <Container maxWidth="lg" sx={{ py: 2 }}>
      <Box
        component={RouterLink}
        to="/vocab"
        sx={{
          display: 'block',
          textDecoration: 'none',
          borderRadius: 4,
          p: { xs: 3, sm: 4 },
          color: '#fff',
          background: 'linear-gradient(120deg, #FF7A3D 0%, #FF4D4F 100%)',
          boxShadow: '0 18px 40px rgba(255,77,79,0.28)',
          position: 'relative',
          overflow: 'hidden',
          '&:hover': { transform: 'translateY(-2px)', transition: 'transform .2s' },
        }}
      >
        {/* glow accents */}
        <Box
          sx={{
            position: 'absolute',
            top: -40,
            right: -20,
            width: 180,
            height: 180,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.16)',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: -60,
            left: -30,
            width: 160,
            height: 160,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.10)',
          }}
        />

        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 2, sm: 4 },
            flexWrap: 'wrap',
          }}
        >
          <Box sx={{ flex: '1 1 320px', minWidth: 260 }}>
            <Chip
              icon={<BoltIcon />}
              label="NEW"
              sx={{
                bgcolor: 'rgba(255,255,255,0.22)',
                color: '#fff',
                fontWeight: 800,
                letterSpacing: 1,
                mb: 1.5,
              }}
            />
            <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1.15 }}>
              尖峰词汇 · IGCSE 词汇
            </Typography>
            <Typography sx={{ mt: 1.2, fontSize: 16, color: 'rgba(255,255,255,0.92)', maxWidth: 520 }}>
              3 分钟学 5 词——中→英 / 英→中 四选一，红绿即时反馈、错词自动归档、艾宾浩斯间隔复习曲线。
            </Typography>
            <Box
              component="span"
              sx={{
                mt: 2.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                px: 3,
                py: 1,
                bgcolor: '#fff',
                color: '#FF4D4F',
                fontWeight: 800,
                borderRadius: 4,
                boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
              }}
            >
              立即开始 <ArrowForwardIcon fontSize="small" />
            </Box>
          </Box>

          <Box sx={{ flex: '0 0 auto', display: { xs: 'none', sm: 'block' } }}>
            <SpikeBoneSprint size={170} />
          </Box>
        </Box>
      </Box>
    </Container>
  );
}
