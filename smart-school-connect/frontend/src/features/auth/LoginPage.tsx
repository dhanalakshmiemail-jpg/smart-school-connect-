import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Chip, Collapse, Link, Typography } from '@mui/material';
import { GraduationCap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import * as yup from 'yup';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { AppButton } from '../../components/ui/AppButton';
import { AppPasswordField } from '../../components/ui/AppPasswordField';
import { AppTextField } from '../../components/ui/AppTextField';
import { AppThemeToggle } from '../../components/ui/AppThemeToggle';
import { authApi } from '../../services/endpoints';
import { errorMessage } from '../../services/api';
import { clearError, staffLogin } from './authSlice';

const loginSchema = yup.object({
  identifier: yup.string().trim().required('Enter your email or User ID'),
  password: yup.string().required('Enter your password or PIN'),
});

const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO !== 'false';
const demo = [
  { label: 'Administrator', a: 'admin@evergreen.demo', b: 'Demo@1234' },
  { label: 'Teacher', a: 'teacher@evergreen.demo', b: 'Demo@1234' },
  { label: 'Parent', a: 'parent@evergreen.demo', b: 'Demo@1234' },
  { label: 'Student', a: 'STU001', b: '1111' },
] as const;

function Illustration() {
  return (
    <svg viewBox="0 0 480 360" role="img" aria-label="Illustration of an open book, a growing plant and a sun" style={{ width: '100%', maxWidth: 440 }}>
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd58a" /><stop offset="1" stopColor="#ff9f68" /></linearGradient>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.95" /><stop offset="1" stopColor="#e6e1ff" stopOpacity="0.9" /></linearGradient>
      </defs>
      <circle cx="380" cy="80" r="46" fill="url(#g1)" style={{ animation: 'floaty 6s ease-in-out infinite' }} />
      <path d="M60 250c0-50 40-70 90-70s90 20 90 70z" fill="#ffffff" opacity="0.14" />
      <path d="M90 270c70-24 110-24 150 8 40-32 80-32 150-8v-120c-70-24-110-24-150 8-40-32-80-32-150-8z" fill="url(#g2)" />
      <path d="M240 158v120" stroke="#8b7dff" strokeWidth="4" />
      <g stroke="#a99fff" strokeWidth="4" strokeLinecap="round"><path d="M120 190h80M120 212h70M120 234h76M280 190h80M280 212h70M280 234h76" /></g>
      <g style={{ animation: 'floaty 5s ease-in-out infinite' }}>
        <path d="M240 150c0-40 0-60 0-90" stroke="#5ed6a0" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M240 112c-34-4-48-24-50-42 32 0 50 14 50 42z" fill="#5ed6a0" />
        <path d="M240 90c30-2 46-20 48-38-30 0-48 12-48 38z" fill="#35b985" />
        <circle cx="240" cy="54" r="12" fill="#ffd1e8" /><circle cx="240" cy="54" r="5" fill="#ff8cc6" />
      </g>
      <g fill="#ffffff" opacity="0.5"><circle cx="70" cy="90" r="5" /><circle cx="430" cy="210" r="6" /><circle cx="110" cy="320" r="4" /></g>
    </svg>
  );
}

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { busy, error } = useAppSelector((s) => s.auth);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotMsg, setForgotMsg] = useState('');

  // Start every visit to this page without a stale error from an earlier attempt.
  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const form = useForm({ resolver: yupResolver(loginSchema), defaultValues: { identifier: '', password: '' } });

  const fill = (d: (typeof demo)[number]) => {
    dispatch(clearError());
    form.setValue('identifier', d.a, { shouldValidate: true });
    form.setValue('password', d.b, { shouldValidate: true });
  };

  const onSubmit = form.handleSubmit(async (v) => {
    const r = await dispatch(staffLogin({ identifier: v.identifier.trim(), password: v.password }));
    // One sign-in for every role: go straight to that account's own dashboard.
    if (staffLogin.fulfilled.match(r)) navigate(`/${r.payload.role}/dashboard`, { replace: true });
  });

  const forgot = async () => {
    try {
      const id = form.getValues('identifier') || 'unknown';
      setForgotMsg((await authApi.forgot(id)).message);
    } catch (e) {
      setForgotMsg(errorMessage(e));
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.05fr 1fr' } }}>
      <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 6, color: '#fff', background: 'linear-gradient(145deg, #5b47e8 0%, #8b5cf6 50%, #c06ad9 100%)', textAlign: 'center' }}>
        <Illustration />
        <Typography variant="h4" sx={{ mt: 2, color: '#fff' }}>One place for every part of school life</Typography>
        <Typography sx={{ mt: 1.5, maxWidth: 440, opacity: 0.92 }}>Students learn, teachers guide, parents support and administrators keep everything running, each in a workspace built for them.</Typography>
      </Box>

      <Box sx={{ display: 'grid', placeItems: 'center', p: { xs: 2, sm: 4 }, position: 'relative' }}>
        <Box sx={{ position: 'absolute', top: 12, right: 12 }}><AppThemeToggle /></Box>
        <Box sx={{ width: '100%', maxWidth: 440 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 3 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: 3, bgcolor: 'primary.main', color: 'primary.contrastText', display: 'grid', placeItems: 'center' }}><GraduationCap size={24} /></Box>
            <Typography variant="h5" component="h1">Smart School Connect</Typography>
          </Box>
          <Typography color="text.secondary" sx={{ mb: 2.5 }}>Welcome back. One sign-in for students, teachers, parents and administrators.</Typography>

          {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>{error}{SHOW_DEMO && /did not match/.test(error) ? ' Demo accounts only exist after the demo data has been loaded (npm run seed in the backend folder).' : ''}</Alert>}

          <Box component="form" noValidate onSubmit={onSubmit} sx={{ display: 'grid', gap: 2 }}>
            <AppTextField label="Email or User ID" autoComplete="username" autoFocus {...form.register('identifier')} error={!!form.formState.errors.identifier} helperText={form.formState.errors.identifier?.message} />
            <AppPasswordField label="Password or student PIN" autoComplete="current-password" {...form.register('password')} error={!!form.formState.errors.password} helperText={form.formState.errors.password?.message ?? 'Students: enter your User ID above and your PIN here.'} />
            <AppButton type="submit" size="large" loading={busy}>Sign in</AppButton>
          </Box>

          <Box sx={{ mt: 2 }}>
            <Link component="button" type="button" underline="hover" onClick={() => { setForgotOpen((o) => !o); if (!forgotOpen) forgot(); }}>Forgot password or PIN?</Link>
            <Collapse in={forgotOpen}>{forgotMsg && <Alert severity="info" sx={{ mt: 1.5, borderRadius: 3 }}>{forgotMsg}</Alert>}</Collapse>
          </Box>

          {SHOW_DEMO && (
            <Box sx={{ mt: 4, p: 2, borderRadius: 4, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Explore the demo</Typography>
              <Typography variant="caption" color="text.secondary">Tap a role to fill in demo credentials, then press Sign in. Demo data only.</Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                {demo.map((d) => <Chip key={d.label} label={d.label} onClick={() => fill(d)} color="primary" variant="outlined" />)}
              </Box>
            </Box>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>
            Invitations and new accounts are created by your school administrator.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
