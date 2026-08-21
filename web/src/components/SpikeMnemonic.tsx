import { useEffect, useState } from 'react';
import { Box } from '@mui/material';

/**
 * Tom & Jerry-style mnemonic image for a word.
 *
 * Tries the backend proxy `POST /api/image { word }` (zhipu CogView-3 per
 * PLAN_stage5 §七补). On any failure, `error:'unavailable'`, or missing key,
 * it gracefully falls back to a hand-drawn Spike (bull terrier) SVG placeholder
 * so the dictionary page never shows a broken image.
 */

type Status = 'loading' | 'ok' | 'fallback';

/** Original hand-drawn Spike placeholder — no external asset, no copyright risk. */
function SpikePlaceholder({ word }: { word: string }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 240 200"
      sx={{ width: '100%', height: 'auto', display: 'block', borderRadius: 4, bgcolor: '#FFF7ED' }}
      role="img"
      aria-label={`${word} 助记占位图`}
    >
      <rect x="0" y="0" width="240" height="200" rx="16" fill="#FFF3E0" />
      {/* bone */}
      <g transform="rotate(-18 200 40)">
        <rect x="176" y="30" width="48" height="14" rx="7" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="176" cy="30" r="9" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="176" cy="44" r="9" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="224" cy="30" r="9" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
        <circle cx="224" cy="44" r="9" fill="#FFFDF7" stroke="#1F1A2E" strokeWidth="2" />
      </g>
      {/* Spike head (egg shape) */}
      <path
        d="M120 70 C92 70 76 96 76 126 C76 156 98 182 120 182 C142 182 164 156 164 126 C164 96 148 70 120 70 Z"
        fill="#FFFFFF"
        stroke="#1F1A2E"
        strokeWidth="3"
      />
      <path d="M84 96 L78 72 L100 88 Z" fill="#EFECF7" stroke="#1F1A2E" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M156 96 L162 72 L140 88 Z" fill="#EFECF7" stroke="#1F1A2E" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="104" cy="120" rx="9" ry="11" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2.5" />
      <ellipse cx="136" cy="120" rx="9" ry="11" fill="#FFFFFF" stroke="#1F1A2E" strokeWidth="2.5" />
      <circle cx="105" cy="122" r="4.6" fill="#1F1A2E" />
      <circle cx="137" cy="122" r="4.6" fill="#1F1A2E" />
      <ellipse cx="120" cy="146" rx="8" ry="6" fill="#1F1A2E" />
      <path d="M120 152 L120 158 M120 158 Q110 164 104 158 M120 158 Q130 164 136 158" fill="none" stroke="#1F1A2E" strokeWidth="2.4" strokeLinecap="round" />
      {/* spiked collar */}
      <path d="M80 172 Q120 188 160 172 L160 178 Q120 194 80 178 Z" fill="#6D58FF" stroke="#4F3FD6" strokeWidth="1.5" />
      <text x="120" y="56" textAnchor="middle" fontSize="20" fontWeight="800" fill="#E23B3B" fontFamily="inherit">
        {word.slice(0, 14)}
      </text>
      <text x="120" y="196" textAnchor="middle" fontSize="11" fill="#9A8FB8" fontFamily="inherit">
        Spike 助记占位图
      </text>
    </Box>
  );
}

export interface SpikeMnemonicProps {
  word: string;
  /** Square-ish height for the image area. */
  height?: number | string;
}

export default function SpikeMnemonic({ word, height = 220 }: SpikeMnemonicProps) {
  const [status, setStatus] = useState<Status>('loading');
  const [imgUrl, setImgUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setImgUrl('');

    fetch('/api/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad status'))))
      .then((data: { url?: string; error?: string }) => {
        if (cancelled) return;
        if (data.error === 'unavailable' || !data.url) {
          setStatus('fallback');
        } else {
          setImgUrl(data.url);
          setStatus('ok');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('fallback');
      });

    return () => {
      cancelled = true;
    };
  }, [word]);

  if (status === 'ok') {
    return (
      <Box
        component="img"
        src={imgUrl}
        alt={`${word} 助记图`}
        onError={() => setStatus('fallback')}
        sx={{ width: '100%', height, objectFit: 'cover', borderRadius: 4, bgcolor: '#FFF7ED' }}
      />
    );
  }

  if (status === 'fallback') {
    return <SpikePlaceholder word={word} />;
  }

  // loading
  return (
    <Box
      sx={{
        width: '100%',
        height,
        borderRadius: 4,
        bgcolor: 'linear-gradient(135deg,#FFF3E0,#FFE0C2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'text.secondary',
        fontSize: 14,
      }}
    >
      生成助记图…
    </Box>
  );
}
