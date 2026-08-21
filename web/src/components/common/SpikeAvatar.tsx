import { Box, SxProps, Theme } from '@mui/material';

export interface SpikeAvatarProps {
  /** Pixel size of the square avatar. */
  size?: number;
  /** Extra MUI sx applied to the root svg. */
  sx?: SxProps<Theme>;
}

/**
 * Spike — a richer, dimensional bull terrier mascot (Tom & Jerry style).
 * Drawn inline as SVG so it scales and recolors without external assets.
 * Features the breed's egg-shaped head, pointed ears, big glossy eyes, and
 * his trademark spiked collar (recolored to the brand purple).
 * This is an original cartoon placeholder, NOT the Warner Bros. character.
 */
export default function SpikeAvatar({ size = 48, sx }: SpikeAvatarProps) {
  return (
    <Box
      component="svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label="Spike 斗牛梗吉祥物"
      sx={{ display: 'block', ...sx }}
    >
      {/* soft drop shadow */}
      <ellipse cx="32" cy="58" rx="20" ry="3.4" fill="#1F1A2E" opacity="0.12" />

      {/* ears (pointed, folded back) */}
      <path d="M15 18 L11 4 L24 13 Z" fill="#E9E6F2" stroke="#1F1A2E" strokeWidth="2" strokeLinejoin="round" />
      <path d="M49 18 L53 4 L40 13 Z" fill="#E9E6F2" stroke="#1F1A2E" strokeWidth="2" strokeLinejoin="round" />

      {/* head — bull terrier egg shape with light shading */}
      <path
        d="M32 9
           C18 9 11 19 11 30
           C11 42 19 52 32 52
           C45 52 53 42 53 30
           C53 19 46 9 32 9 Z"
        fill="#FFFFFF"
        stroke="#1F1A2E"
        strokeWidth="2"
      />
      {/* cheek shading for dimension */}
      <path
        d="M32 11 C44 11 50 20 50 30 C50 40 44 50 32 50 C40 47 44 39 44 30 C44 21 40 14 32 11 Z"
        fill="#ECE9F2"
        opacity="0.7"
      />

      {/* brows */}
      <path d="M20 24 Q25 21 30 24" fill="none" stroke="#1F1A2E" strokeWidth="2" strokeLinecap="round" />
      <path d="M34 24 Q39 21 44 24" fill="none" stroke="#1F1A2E" strokeWidth="2" strokeLinecap="round" />

      {/* eyes with glossy highlights */}
      <ellipse cx="24" cy="29" rx="4.4" ry="5.2" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="1.8" />
      <ellipse cx="40" cy="29" rx="4.4" ry="5.2" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="1.8" />
      <circle cx="25" cy="30" r="2.6" fill="#1F1A2E" />
      <circle cx="41" cy="30" r="2.6" fill="#1F1A2E" />
      <circle cx="24" cy="28" r="0.9" fill="#FFFFFF" />
      <circle cx="40" cy="28" r="0.9" fill="#FFFFFF" />

      {/* muzzle */}
      <path
        d="M22 38 Q32 35 42 38 Q40 47 32 47 Q24 47 22 38 Z"
        fill="#FFFFFF"
        stroke="#1F1A2E"
        strokeWidth="1.8"
      />
      {/* nose */}
      <ellipse cx="32" cy="40" rx="3.6" ry="2.8" fill="#1F1A2E" />
      <ellipse cx="30.8" cy="39.2" rx="1" ry="0.8" fill="#FFFFFF" opacity="0.8" />
      {/* mouth + little tongue */}
      <path d="M32 42.5 L32 45 M32 45 Q27 48 24 45 M32 45 Q37 48 40 45" fill="none" stroke="#1F1A2E" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M30 45 Q32 50 34 45 Q33 47 31 47 Z" fill="#EB5757" />

      {/* signature spiked collar (brand purple) */}
      <path d="M13 50 Q32 57 51 50 L51 53 Q32 60 13 53 Z" fill="#6D58FF" stroke="#4F3FD6" strokeWidth="1" />
      <path d="M16 50 l2 -4 2 4 Z M24 52 l2 -4 2 4 Z M32 53 l2 -4 2 4 Z M40 52 l2 -4 2 4 Z M48 50 l2 -4 2 4 Z" fill="#F59E0B" stroke="#4F3FD6" strokeWidth="0.6" />
    </Box>
  );
}
