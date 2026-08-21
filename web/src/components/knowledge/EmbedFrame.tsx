import { useEffect, useRef, useState } from 'react';
import { Box, Button, Typography, CircularProgress, Paper } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useInViewport } from '../../hooks/useInViewport';
import type { EmbedDescriptor } from '../../types/embed';

const TIMEOUT_MS = 8000;

/**
 * Lazily mounts an iframe when scrolled into view.
 * On load error or 8s timeout, falls back to an external-link button.
 */
export default function EmbedFrame({ embed }: { embed: EmbedDescriptor }) {
  const { ref, inView } = useInViewport<HTMLDivElement>();
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const loadedRef = useRef(false);

  const isPlaceholder = embed.status === 'placeholder' || !embed.url;
  const showFallback = errored || isPlaceholder;

  useEffect(() => {
    loadedRef.current = loaded;
  }, [loaded]);

  useEffect(() => {
    if (!inView || loaded) return;
    const timer = setTimeout(() => {
      if (!loadedRef.current) setErrored(true);
    }, TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [inView, loaded]);

  return (
    <Box ref={ref}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        {embed.title}
      </Typography>

      {showFallback ? (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: 4,
            bgcolor: 'rgba(31,26,46,0.04)',
            border: '1px dashed rgba(31,26,46,0.18)',
            textAlign: 'center',
          }}
        >
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
            {isPlaceholder
              ? '该互动暂以外部链接提供，点击前往体验。'
              : '实验加载超时，已为你切换为外部链接。'}
          </Typography>
          <Button
            variant="outlined"
            color="primary"
            endIcon={<OpenInNewIcon />}
            href={embed.fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            打开 {embed.title}
          </Button>
        </Paper>
      ) : inView ? (
        loaded ? (
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              pt: '56.25%',
              borderRadius: 4,
              overflow: 'hidden',
              border: '1px solid rgba(31,26,46,0.1)',
            }}
          >
            <iframe
              src={embed.url}
              title={embed.title}
              loading="lazy"
              allow="fullscreen; accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
              onLoad={() => setLoaded(true)}
              onError={() => setErrored(true)}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            />
          </Box>
        ) : (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              py: 6,
              color: 'text.secondary',
            }}
          >
            <CircularProgress size={26} sx={{ mr: 1 }} /> 正在加载实验…
          </Box>
        )
      ) : (
        <Box sx={{ py: 6, textAlign: 'center', color: 'text.disabled' }}>滚动到此处加载实验</Box>
      )}
    </Box>
  );
}
