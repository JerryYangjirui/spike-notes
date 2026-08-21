import { Box, Typography } from '@mui/material';
import ScienceIcon from '@mui/icons-material/Science';
import { resolveEmbeds } from '../../config/embedMap';
import EmbedFrame from './EmbedFrame';

/** "动手实验室" — renders the lab embeds. Silently hidden when lab is "无". */
export default function LabSection({ lab }: { lab: string }) {
  const embeds = resolveEmbeds(lab);
  if (embeds.length === 0) return null;

  return (
    <Box sx={{ mt: 2 }}>
      <Typography
        variant="subtitle1"
        sx={{ fontWeight: 800, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}
      >
        <ScienceIcon fontSize="small" /> 动手实验室
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {embeds.map((e) => (
          <EmbedFrame key={e.key} embed={e} />
        ))}
      </Box>
    </Box>
  );
}
