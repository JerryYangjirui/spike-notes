import { Paper, Typography, Chip } from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';

export interface DisabledCardProps {
  title: string;
  badge?: string;
  hint?: string;
}

/** Greyed-out "coming soon" card used for reserved tracks / subjects. */
export default function DisabledCard({ title, badge = '即将上线', hint }: DisabledCardProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: '4px',
        bgcolor: 'rgba(31,26,46,0.04)',
        border: '1.5px dashed rgba(31,26,46,0.18)',
        opacity: 0.85,
        textAlign: 'center',
        height: '100%',
      }}
    >
      <Chip
        size="small"
        icon={<LockIcon fontSize="small" />}
        label={badge}
        sx={{ bgcolor: 'rgba(31,26,46,0.08)', color: 'text.secondary', mb: 1.5 }}
      />
      <Typography variant="h6" sx={{ color: 'text.secondary' }}>
        {title}
      </Typography>
      {hint && (
        <Typography variant="body2" sx={{ color: 'text.disabled', mt: 0.5 }}>
          {hint}
        </Typography>
      )}
    </Paper>
  );
}
