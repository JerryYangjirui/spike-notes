import { Box } from '@mui/material';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import SpikeChat from '../SpikeChat';
import CookieConsent from '../CookieConsent';
import { usePageviewTracker } from '../../lib/analytics';

/** Root layout: sticky navbar + routed page + footer + global Spike AI tutor. */
export default function Layout() {
  usePageviewTracker();
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Navbar />
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>
      <Footer />
      <SpikeChat />
      <CookieConsent />
    </Box>
  );
}
