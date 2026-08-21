import { Box, Typography } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import SpikeAvatar from '../common/SpikeAvatar';
import SpikeBubble from '../common/SpikeBubble';
import CnRefToggle from './CnRefToggle';
import LabSection from './LabSection';
import VizSection from './VizSection';
import type { KnowledgePoint } from '../../types/knowledge';

export interface KnowledgeCardProps {
  kp: KnowledgePoint;
  /** Accent color for the subject (syllabus code color). */
  subjectColor: string;
}

/**
 * The site's reusable core component: a single knowledge point, rendered flat
 * (no card boxes). Header (name + en term + Spike avatar) → dictionary-style
 * IGCSE / 国内 definition → exam focus → pitfall → labs/viz → Spike bubbles.
 */
export default function KnowledgeCard({ kp, subjectColor }: KnowledgeCardProps) {
  return (
    <Box
      sx={{
        py: 3,
        px: { xs: 0.5, md: 1 },
        borderBottom: '1px solid',
        borderColor: 'rgba(31,26,46,0.10)',
      }}
    >
      {/* Card header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 0.5 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: subjectColor }}>
            <Box
              component="span"
              sx={{ fontSize: 12, fontWeight: 800, bgcolor: subjectColor, color: '#fff', px: 0.75, py: 0.15, borderRadius: 4, mr: 1, verticalAlign: 'middle' }}
            >
              {kp.id}
            </Box>
            {kp.name}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {kp.en_term}
          </Typography>
        </Box>
        <SpikeAvatar size={40} sx={{ flexShrink: 0, mt: 0.5 }} />
      </Box>

      {/* Dictionary-style definition (IGCSE + 国内) */}
      <CnRefToggle defIntl={kp.def_intl} cnRef={kp.cn_ref} />

      {/* Worked examples */}
      {kp.examples && kp.examples.trim() && (
        <Box sx={{ mt: 1.5, mb: 0.5, display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <MenuBookIcon fontSize="small" sx={{ color: 'secondary.main', mt: 0.3, flexShrink: 0 }} />
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
              例题 ·{' '}
              <Box component="span" sx={{ fontWeight: 500, color: 'text.secondary', fontSize: 12 }}>
                Worked examples
              </Box>
            </Typography>
            <Typography variant="body2" sx={{ lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {kp.examples}
            </Typography>
          </Box>
        </Box>
      )}

      {/* Exam focus */}
      <Box sx={{ mt: 2, display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <SchoolIcon fontSize="small" sx={{ color: 'primary.main', mt: 0.3, flexShrink: 0 }} />
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
            考点
          </Typography>
          <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
            {kp.exam}
          </Typography>
        </Box>
      </Box>

      {/* Pitfall — flat, no box */}
      <Box sx={{ mt: 1.5, display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <WarningAmberIcon fontSize="small" sx={{ color: 'error.main', mt: 0.3, flexShrink: 0 }} />
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'error.main' }}>
            易错点
          </Typography>
          <Typography variant="body2" sx={{ lineHeight: 1.6, color: 'error.main' }}>
            {kp.pitfall}
          </Typography>
        </Box>
      </Box>

      {/* Labs + visualization */}
      <LabSection lab={kp.lab} />
      <VizSection viz={kp.viz} />

      {/* Footer bubbles (Tom & Jerry comic flavor) */}
      <Box sx={{ mt: 1 }}>
        <SpikeBubble tone="prompt" text={kp.spike_prompt} />
        <SpikeBubble tone="story" text={kp.story} />
      </Box>
    </Box>
  );
}
