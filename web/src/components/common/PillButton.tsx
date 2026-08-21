import { Button, ButtonProps } from '@mui/material';
import { Link } from 'react-router-dom';

export interface PillButtonProps extends ButtonProps {
  /** When provided, renders as a router Link. */
  to?: string;
}

/** Brand purple pill CTA — wraps MUI Button with the canonical rounded style. */
export default function PillButton({ to, children, ...rest }: PillButtonProps) {
  if (to) {
    return (
      <Button component={Link} to={to} variant="contained" color="primary" {...rest}>
        {children}
      </Button>
    );
  }
  return (
    <Button variant="contained" color="primary" {...rest}>
      {children}
    </Button>
  );
}
