import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

function Status({ code, title, text }: { code: string; title: string; text: string }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3, textAlign: 'center' }}>
      <Box>
        <Typography sx={{ fontSize: '4rem', fontWeight: 800, color: 'primary.main' }}>{code}</Typography>
        <Typography variant="h5">{title}</Typography>
        <Typography color="text.secondary" sx={{ my: 1.5 }}>{text}</Typography>
        <Button component={Link} to="/" variant="contained">Go to my home</Button>
      </Box>
    </Box>
  );
}
export const NotFoundPage = () => <Status code="404" title="Page not found" text="That page does not exist or has moved." />;
export const UnauthorizedPage = () => <Status code="403" title="Not your area" text="Your account does not have access to that part of the app." />;
