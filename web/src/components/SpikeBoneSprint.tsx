import { Box, SxProps, Theme } from '@mui/material';

export interface SpikeBoneSprintProps {
  size?: number;
  sx?: SxProps<Theme>;
}

/**
 * Spike (bull terrier mascot) sprinting forward holding a bone — used on the
 * orange-red 尖峰词汇 promo card. Original cartoon, hand-drawn SVG, no external assets.
 */
export default function SpikeBoneSprint({ size = 160, sx }: SpikeBoneSprintProps) {
  return (
    <Box
      component="svg"
      viewBox="0 0 200 160"
      width={size}
      height={(size * 160) / 200}
      sx={{ display: 'block', ...sx }}
      role="img"
      aria-label="Spike 斗牛梗冲刺拿骨头"
    >
      {/* motion lines */}
      <g stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7">
        <line x1="8" y1="60" x2="34" y2="60" />
        <line x1="4" y1="80" x2="30" y2="80" />
        <line x1="10" y1="100" x2="36" y2="100" />
      </g>
      {/* ground shadow */}
      <ellipse cx="110" cy="146" rx="64" ry="7" fill="#1F1A2E" opacity="0.12" />

      {/* legs (running pose) */}
      <path d="M96 118 L84 144 L92 144 L104 120 Z" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M120 120 L134 142 L126 144 L114 122 Z" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2.5" strokeLinejoin="round" />

      {/* body */}
      <path
        d="M70 96 C70 70 100 64 130 70 C150 74 162 86 160 104 C158 120 140 126 116 124 C96 122 70 118 70 96 Z"
        fill="#FFFFFF"
        stroke="#1F1A2E"
        strokeWidth="3"
      />
      {/* tail */}
      <path d="M70 92 Q54 84 50 70" fill="none" stroke="#1F1A2E" strokeWidth="3" strokeLinecap="round" />

      {/* head (egg shape) leaning forward */}
      <path
        d="M150 52 C132 50 120 64 120 84 C120 104 136 116 154 114 C172 112 184 96 182 76 C180 60 168 54 150 52 Z"
        fill="#FFFFFF"
        stroke="#1F1A2E"
        strokeWidth="3"
      />
      {/* ears */}
      <path d="M128 60 L122 44 L138 54 Z" fill="#EFECF7" stroke="#1F1A2E" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M150 52 L154 36 L166 50 Z" fill="#EFECF7" stroke="#1F1A2E" strokeWidth="2.4" strokeLinejoin="round" />
      {/* eyes */}
      <ellipse cx="142" cy="80" rx="5" ry="6" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2" />
      <ellipse cx="164" cy="80" rx="5" ry="6" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2" />
      <circle cx="143" cy="82" r="2.6" fill="#1F1A2E" />
      <circle cx="165" cy="82" r="2.6" fill="#1F1A2E" />
      {/* muzzle + nose */}
      <path d="M138 94 Q155 90 172 94 Q168 104 155 104 Q144 104 138 94 Z" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2" />
      <ellipse cx="156" cy="96" rx="4" ry="3" fill="#1F1A2E" />
      {/* spiked collar */}
      <path d="M124 110 Q140 120 158 110 L158 115 Q140 125 124 115 Z" fill="#6D58FF" stroke="#4F3FD6" strokeWidth="1.4" />

      {/* front paw holding bone */}
      <path d="M150 106 L172 112 L170 120 L148 114 Z" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2.4" strokeLinejoin="round" />

      {/* bone in paw */}
      <g transform="rotate(12 182 116)">
        <rect x="166" y="110" width="34" height="11" rx="5.5" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="166" cy="110" r="7" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="166" cy="121" r="7" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="200" cy="110" r="7" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="200" cy="121" r="7" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
      </g>
    </Box>
  );
}
