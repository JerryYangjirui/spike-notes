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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SchoolIcon from '@mui/icons-material/School';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { useState } from 'react';
import SpikeAvatar from '../common/SpikeAvatar';
import PillButton from '../common/PillButton';
import { NAV_ITEMS, BRAND } from '../../theme/brand';
import { clearAllVocabData } from '../../lib/vocabStorage';
import OnboardingTutorial, { openTutorial } from '../OnboardingTutorial';

/** Top navigation: Spike logo + nav links + purple "开始学习" pill. */
export default function Navbar() {
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const isMobile = useMediaQuery('(max-width: 768px)');
  const location = useLocation();

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  const handleConfirmClear = () => {
    clearAllVocabData();
    setConfirmClear(false);
    // 重新加载，让所有已挂载的 vocab 视图从空 store 重建（归零）。
    window.location.reload();
  };

  return (
    <>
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
              <Tooltip title="新手教程：查资料、背单词、Spike 助教">
                <Button
                  onClick={openTutorial}
                  startIcon={<SchoolIcon />}
                  sx={{
                    ml: 1,
                    borderRadius: 4,
                    px: 1.5,
                    color: 'text.secondary',
                    border: '1px solid',
                    borderColor: 'rgba(31,26,46,0.15)',
                    '&:hover': { color: 'primary.main', borderColor: 'primary.main', bgcolor: 'rgba(109,88,255,0.06)' },
                  }}
                >
                  教程
                </Button>
              </Tooltip>
              <Tooltip title="清除本机所有学习数据（单词记录、生词本、错题本等），不影响网站访问统计">
                <Button
                  onClick={() => setConfirmClear(true)}
                  startIcon={<DeleteOutlineIcon />}
                  sx={{
                    ml: 1,
                    borderRadius: 4,
                    px: 1.5,
                    color: 'text.secondary',
                    border: '1px solid',
                    borderColor: 'rgba(31,26,46,0.15)',
                    '&:hover': { color: '#E53935', borderColor: '#E53935', bgcolor: 'rgba(229,57,53,0.06)' },
                  }}
                >
                  清除数据
                </Button>
              </Tooltip>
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
                <MenuItem
                  onClick={() => {
                    setAnchor(null);
                    openTutorial();
                  }}
                >
                  新手教程
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    setAnchor(null);
                    setConfirmClear(true);
                  }}
                  sx={{ color: '#E53935', fontWeight: 700 }}
                >
                  清除所有学习数据
                </MenuItem>
              </Menu>
            </>
          )}
        </Toolbar>
      </Container>

      <Dialog open={confirmClear} onClose={() => setConfirmClear(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
          <DeleteOutlineIcon sx={{ color: '#E53935' }} />
          清除所有学习数据？
        </DialogTitle>
        <DialogContent sx={{ color: 'text.secondary', fontSize: 14, lineHeight: 1.7 }}>
          此操作会删除本机浏览器中保存的全部学习数据，包括：
          <Box component="ul" sx={{ my: 1, pl: 3 }}>
            <li>单词学习记录与复习进度（SM-2 间隔记忆状态）</li>
            <li>生词本 / 收藏</li>
            <li>错题本（错误次数等）</li>
            <li>每日背词计划设置</li>
          </Box>
          操作不可撤销。但<b>网站的访问统计不受影响</b>——访问量、来源等数据存储在服务器后端，不在本机，清不掉也无需清，你的 stats 看板照常显示。
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmClear(false)} sx={{ color: 'text.secondary' }}>
            取消
          </Button>
          <Button
            onClick={handleConfirmClear}
            variant="contained"
            startIcon={<DeleteOutlineIcon />}
            sx={{ bgcolor: '#E53935', '&:hover': { bgcolor: '#C62828' } }}
          >
            确认清除
          </Button>
        </DialogActions>
      </Dialog>
      </AppBar>
      <OnboardingTutorial />
    </>
  );
}
