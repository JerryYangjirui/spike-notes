import { Box, Typography } from '@mui/material';

export interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
}

/** Consistent section title used across marketing pages. */
export default function SectionHeading({ title, subtitle, align = 'center' }: SectionHeadingProps) {
  return (
    <Box sx={{ textAlign: align, mb: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.main' }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography
          variant="body1"
          sx={{ color: 'text.secondary', mt: 1, maxWidth: 640, mx: align === 'center' ? 'auto' : 0 }}
        >
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}
