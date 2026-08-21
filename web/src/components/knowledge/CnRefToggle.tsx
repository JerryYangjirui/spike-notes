import { Box, Typography } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';

export interface CnRefToggleProps {
  defIntl: string;
  cnRef: string;
}

/**
 * Dictionary-style knowledge entry.
 * Renders BOTH the IGCSE definition and the domestic (人教版) cross-reference
 * stacked vertically — like a bilingual dictionary entry — with no boxes.
 */
export default function CnRefToggle({ defIntl, cnRef }: CnRefToggleProps) {
  return (
    <Box sx={{ mt: 2 }}>
      {/* IGCSE definition */}
      <Box sx={{ mb: 1.75 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
          <SchoolIcon fontSize="small" sx={{ color: 'primary.main' }} />
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '0.06em', lineHeight: 1 }}
          >
            IGCSE 定义
          </Typography>
        </Box>
        <Typography variant="body1" sx={{ lineHeight: 1.75, pl: 3.5, color: 'text.primary' }}>
          {defIntl}
        </Typography>
      </Box>

      {/* Domestic cross-reference */}
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
          <MenuBookIcon fontSize="small" sx={{ color: 'secondary.main' }} />
          <Typography
            variant="overline"
            sx={{ color: 'secondary.main', fontWeight: 800, letterSpacing: '0.06em', lineHeight: 1 }}
          >
            国内对照
          </Typography>
        </Box>
        <Typography variant="body1" sx={{ lineHeight: 1.75, pl: 3.5, color: 'text.primary' }}>
          {cnRef}
        </Typography>
      </Box>
    </Box>
  );
}
