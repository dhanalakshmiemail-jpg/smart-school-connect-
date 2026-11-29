import { TextField, TextFieldProps } from '@mui/material';
import { forwardRef } from 'react';

/** `ref` is forwarded to the underlying input so react-hook-form's register() works. */
export const AppTextField = forwardRef<HTMLInputElement, TextFieldProps>(function AppTextField(props, ref) {
  const shrink = props.type === 'date' || props.type === 'datetime-local' ? { shrink: true } : undefined;
  return <TextField fullWidth inputRef={ref} InputLabelProps={shrink} {...props} />;
});
