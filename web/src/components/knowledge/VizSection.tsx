import { Box, Typography } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { resolveEmbeds } from '../../config/embedMap';
import EmbedFrame from './EmbedFrame';

/** "可视化" — renders the viz embeds. Silently hidden when viz is "无". */
export default function VizSection({ viz }: { viz: string }) {
  const embeds = resolveEmbeds(viz);
  if (embeds.length === 0) return null;

  return (
    <Box sx={{ mt: 2 }}>
      <Typography
        variant="subtitle1"
        sx={{ fontWeight: 800, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}
      >
        <VisibilityIcon fontSize="small" /> 可视化
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {embeds.map((e) => (
          <EmbedFrame key={e.key} embed={e} />
        ))}
      </Box>
    </Box>
  );
}
