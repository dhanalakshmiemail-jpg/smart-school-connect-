import { IconButton, InputAdornment, TextFieldProps } from '@mui/material';
import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { AppTextField } from './AppTextField';

export const AppPasswordField = forwardRef<HTMLInputElement, TextFieldProps>(function AppPasswordField(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <AppTextField
      ref={ref}
      {...props}
      type={show ? 'text' : 'password'}
      InputProps={{
        endAdornment: (
          <InputAdornment position="end">
            <IconButton aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)} edge="end" size="small">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </IconButton>
          </InputAdornment>
        ),
      }}
    />
  );
});
