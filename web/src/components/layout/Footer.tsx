import { Box, Container, Typography, Link as MuiLink, Stack, Divider } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import SpikeAvatar from '../common/SpikeAvatar';
import { NAV_ITEMS, BRAND } from '../../theme/brand';
import { TRACKS } from '../../config/nav';

/** Site footer: brand + nav + reserved tracks. */
export default function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        mt: 8,
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'rgba(31,26,46,0.08)',
        py: 5,
      }}
    >
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} justifyContent="space-between">
          <Box sx={{ maxWidth: 320 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <SpikeAvatar size={36} />
              <Typography sx={{ fontWeight: 800, color: 'primary.main' }}>
                {BRAND.nameEn} {BRAND.nameZh}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {BRAND.tagline}
            </Typography>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
              导航
            </Typography>
            <Stack spacing={0.5}>
              {NAV_ITEMS.map((i) => (
                <MuiLink
                  key={i.to}
                  component={RouterLink}
                  to={i.to}
                  underline="hover"
                  sx={{ color: 'text.secondary', fontSize: 14 }}
                >
                  {i.label}
                </MuiLink>
              ))}
            </Stack>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
              课程体系
            </Typography>
            <Stack spacing={0.5}>
              {TRACKS.map((t) => (
                <Typography
                  key={t.id}
                  variant="body2"
                  sx={{ color: t.enabled ? 'text.secondary' : 'text.disabled' }}
                >
                  {t.name}
                  {!t.enabled ? '（即将上线）' : ''}
                </Typography>
              ))}
            </Stack>
          </Box>
        </Stack>

        <Divider sx={{ my: 3 }} />
        <Typography variant="caption" sx={{ color: 'text.disabled' }}>
          © {new Date().getFullYear()} {BRAND.nameEn} · 静态官网 Demo · Spike 形象为原创占位
        </Typography>
      </Container>
    </Box>
  );
}
