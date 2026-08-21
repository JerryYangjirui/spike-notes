import { Box, Typography } from '@mui/material';
import SpikeAvatar from './SpikeAvatar';

export interface SpikeBubbleProps {
  text: string;
  /** 'prompt' = Spike asking; 'story' = Tom & Jerry narrative. */
  tone?: 'prompt' | 'story';
}

/**
 * Comic speech bubble in the Tom & Jerry visual language.
 * prompt tone → purple tinted bubble with Spike avatar (vertical, single block of text);
 * story tone → dashed horizontal pill, title and text on the same line (long strip).
 */
export default function SpikeBubble({ text, tone = 'prompt' }: SpikeBubbleProps) {
  const isPrompt = tone === 'prompt';
  const bg = isPrompt ? 'primary.light' : '#FFFDF7';
  const borderColor = isPrompt ? 'primary.main' : 'secondary.main';
  // 统一减小圆角（原 borderRadius: 8 / 16px → 现 1.5 / 6px），更尖更克制
  const radius = 1.5;

  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', my: 1 }}>
      {isPrompt && <SpikeAvatar size={40} sx={{ flexShrink: 0 }} />}
      <Box
        sx={{
          position: 'relative',
          bgcolor: bg,
          border: isPrompt ? '2px solid' : '2px dashed',
          borderColor,
          borderRadius: radius,
          px: 2,
          py: isPrompt ? 1.25 : 0.85,
          width: '100%',
          maxWidth: isPrompt ? 560 : '100%',
          boxShadow: '0 4px 14px rgba(109,88,255,0.10)',
        }}
      >
        {isPrompt ? (
          <Typography variant="body2" sx={{ color: 'text.primary', lineHeight: 1.65 }}>
            {text}
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
            <Typography
              variant="caption"
              sx={{
                color: 'secondary.main',
                fontWeight: 800,
                flexShrink: 0,
                whiteSpace: 'nowrap',
                fontSize: 12,
                letterSpacing: 0.3,
                // 用普通空格 + 圆点分隔，避免 "Tom" 的 "o" 在小字号下被字距吞掉
              }}
            >
              Tom&nbsp;·&nbsp;Jerry 小剧场
            </Typography>
            <Box
              component="span"
              sx={{
                flex: '0 0 1px',
                height: 14,
                bgcolor: 'secondary.light',
                opacity: 0.5,
              }}
            />
            <Typography
              variant="body2"
              sx={{ color: 'text.primary', lineHeight: 1.55, flex: 1, minWidth: 200 }}
            >
              {text}
            </Typography>
          </Box>
        )}
        {isPrompt && (
          <Box
            component="span"
            sx={{
              position: 'absolute',
              left: -9,
              top: 14,
              width: 0,
              height: 0,
              borderTop: '8px solid transparent',
              borderBottom: '8px solid transparent',
              borderRight: `10px solid ${bg}`,
            }}
          />
        )}
      </Box>
    </Box>
  );
}
