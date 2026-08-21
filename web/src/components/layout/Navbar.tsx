import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Container,
  useMediaQuery,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { useState } from 'react';
import SpikeAvatar from '../common/SpikeAvatar';
import PillButton from '../common/PillButton';
import { NAV_ITEMS, BRAND } from '../../theme/brand';

/** Top navigation: Spike logo + nav links + purple "开始学习" pill. */
export default function Navbar() {
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const isMobile = useMediaQuery('(max-width: 768px)');
  const location = useLocation();

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'rgba(31,26,46,0.08)',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2 }}>
          <Box
            component={RouterLink}
            to="/"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, textDecoration: 'none', color: 'inherit' }}
          >
            <SpikeAvatar size={40} />
            <Box>
              <Typography sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1 }}>
                {BRAND.nameEn}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {BRAND.nameZh}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          {!isMobile && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {NAV_ITEMS.map((item) =>
                item.chip ? (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    sx={{
                      borderRadius: 4,
                      px: 2,
                      fontWeight: 800,
                      color: '#fff',
                      background: 'linear-gradient(120deg,#FF7A3D,#FF4D4F)',
                      boxShadow: '0 6px 16px rgba(255,77,79,0.32)',
                      '&:hover': { background: 'linear-gradient(120deg,#FF6A28,#F5423F)' },
                    }}
                  >
                    {item.label}
                  </Button>
                ) : (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    sx={{
                      color: isActive(item.to) ? 'primary.main' : 'text.primary',
                      fontWeight: isActive(item.to) ? 800 : 600,
                    }}
                  >
                    {item.label}
                  </Button>
                )
              )}
              <PillButton to="/courses" sx={{ ml: 1 }}>
                开始学习
              </PillButton>
            </Box>
          )}

          {isMobile && (
            <>
              <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="menu">
                <MenuIcon />
              </IconButton>
              <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
                {NAV_ITEMS.map((item) => (
                  <MenuItem
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    onClick={() => setAnchor(null)}
                    sx={
                      item.chip
                        ? { color: '#FF4D4F', fontWeight: 800 }
                        : undefined
                    }
                  >
                    {item.label}
                  </MenuItem>
                ))}
                <MenuItem component={RouterLink} to="/courses" onClick={() => setAnchor(null)}>
                  开始学习
                </MenuItem>
              </Menu>
            </>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
}
