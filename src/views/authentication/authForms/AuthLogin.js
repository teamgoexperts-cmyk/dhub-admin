// src/views/authentication/auth1/Login.js
import React from 'react';
import {
  Box,
  Typography,
  FormGroup,
  FormControlLabel,
  Button,
  Stack,
  Divider,
  Alert,
} from '@mui/material';
import { Form, useFormik, FormikProvider } from 'formik';
import * as Yup from 'yup';
import { Link, useNavigate } from 'react-router';
import CustomCheckbox from '../../theme-elements/CustomCheckbox';
import CustomTextField from '../../theme-elements/CustomTextField';
import CustomFormLabel from '../../theme-elements/CustomFormLabel';
import useAuth from '../../../guards/UseAuth';
import useMounted from '../../../guards/UseMounted';

const AuthLogin = ({ title, subtitle, subtext }) => {
  const mounted = useMounted();
  const { signin } = useAuth();
  const navigate = useNavigate();

  const LoginSchema = Yup.object().shape({
    email: Yup.string().email('Invalid email').required('Email is required'),
    password: Yup.string()
      .min(6, 'Password must be at least 6 characters')
      .required('Password is required'),
  });

  const formik = useFormik({
    initialValues: {
      email: '',
      password: '',
      submit: null,
    },
    validationSchema: LoginSchema,
    onSubmit: async (values, { setErrors, setStatus, setSubmitting }) => {
      try {
        await signin(values.email, values.password);
        if (mounted.current) {
          setStatus({ success: true });
          setSubmitting(false);
          navigate('/');
        }
      } catch (error) {
        if (mounted.current) {
          setStatus({ success: false });
          setErrors({ submit: error.message });
          setSubmitting(false);
        }
      }
    },
  });

  const { errors, touched, handleSubmit, isSubmitting, getFieldProps } = formik;

  return (
    <>
      {title && (
        <Typography fontWeight={700} variant="h3" mb={1}>
          {title}
        </Typography>
      )}
      {subtext}

      <Box mt={4} mb={3}>
        <Divider sx={{ '&::before, &::after': { borderColor: 'rgba(255, 255, 255, 0.06)' } }}>
          <Typography component="span" variant="body1" fontWeight="600" px={2} sx={{ color: '#71e7da', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '0.7rem' }}>
            Account Credentials
          </Typography>
        </Divider>
      </Box>

      {errors.submit && (
        <Box mt={2}>
          <Alert severity="error">{errors.submit}</Alert>
        </Box>
      )}

      <FormikProvider value={formik}>
        <Form noValidate onSubmit={handleSubmit}>
          <Stack spacing={2} mt={2}>
            <Box>
              <CustomFormLabel htmlFor="email" sx={{ color: '#d9f5f1', fontWeight: '600', mb: 1 }}>Email Address</CustomFormLabel>
              <CustomTextField
                fullWidth
                id="email"
                placeholder="admin@doorstephub.com"
                {...getFieldProps('email')}
                error={Boolean(touched.email && errors.email)}
                helperText={touched.email && errors.email}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    backgroundColor: 'rgba(0, 0, 0, 0.4)',
                    '& fieldset': { borderColor: 'rgba(0, 115, 103, 0.3)' },
                    '&:hover fieldset': { borderColor: 'rgba(0, 115, 103, 0.5)' },
                    '&.Mui-focused fieldset': { borderColor: '#007367' },
                    '& input:-webkit-autofill': {
                      WebkitBoxShadow: '0 0 0 1000px #0f2028 inset !important',
                      WebkitTextFillColor: '#d9f5f1 !important',
                    },
                  },
                  '& .MuiOutlinedInput-input': { color: '#d9f5f1' }
                }}
              />
            </Box>
            <Box>
              <CustomFormLabel htmlFor="password" sx={{ color: '#d9f5f1', fontWeight: '600', mb: 1 }}>Password</CustomFormLabel>
              <CustomTextField
                fullWidth
                type="password"
                id="password"
                placeholder="••••••••"
                {...getFieldProps('password')}
                error={Boolean(touched.password && errors.password)}
                helperText={touched.password && errors.password}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    backgroundColor: 'rgba(0, 0, 0, 0.4)',
                    '& fieldset': { borderColor: 'rgba(0, 115, 103, 0.3)' },
                    '&:hover fieldset': { borderColor: 'rgba(0, 115, 103, 0.5)' },
                    '&.Mui-focused fieldset': { borderColor: '#007367' },
                    '& input:-webkit-autofill': {
                      WebkitBoxShadow: '0 0 0 1000px #0f2028 inset !important',
                      WebkitTextFillColor: '#d9f5f1 !important',
                    },
                  },
                  '& .MuiOutlinedInput-input': { color: '#d9f5f1' }
                }}
              />
            </Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <FormGroup>
                <FormControlLabel
                  control={<CustomCheckbox defaultChecked={false} sx={{ color: 'rgba(110, 255, 241, 0.4)' }} />}
                  label={<Typography variant="body2" sx={{ color: '#d9f5f1', opacity: 0.8 }}>Remember this device</Typography>}
                />
              </FormGroup>
              <Typography
                component={Link}
                to="/auth/forgot-password"
                fontWeight="600"
                variant="body2"
                sx={{ textDecoration: 'none', color: '#71e7da', '&:hover': { color: '#fff' } }}
              >
                Forgot Password?
              </Typography>
            </Stack>
            <Box mt={2}>
              <Button
                fullWidth
                type="submit"
                variant="contained"
                size="large"
                sx={{
                  py: 1.5,
                  borderRadius: '12px',
                  backgroundColor: '#007367',
                  boxShadow: '0 8px 16px rgba(0, 115, 103, 0.24)',
                  color: '#fff',
                  fontWeight: '700',
                  fontSize: '1.1rem',
                  textTransform: 'none',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    backgroundColor: '#00897b',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 12px 20px rgba(0, 115, 103, 0.3)',
                  },
                  '&:active': {
                    transform: 'translateY(0)',
                  }
                }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </Box>
          </Stack>
        </Form>
      </FormikProvider>

      {subtitle}
    </>
  );
};

export default AuthLogin;
