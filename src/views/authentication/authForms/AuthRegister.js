import React from 'react';
import { Box, Typography, Button, Divider } from '@mui/material';
import { Link } from 'react-router';

import CustomTextField from '../../../components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '../../../components/forms/theme-elements/CustomFormLabel';
import { Stack } from '@mui/system';
import AuthSocialButtons from './AuthSocialButtons';

const AuthRegister = ({ title, subtitle, subtext }) => (
  <>
    {title ? (
      <Typography fontWeight="700" variant="h3" mb={1}>
        {title}
      </Typography>
    ) : null}

    {subtext}
    <AuthSocialButtons title="Sign up with" />

    <Box mt={3}>
      <Divider>
        <Typography
          component="span"
          color="textSecondary"
          variant="h6"
          fontWeight="400"
          position="relative"
          px={2}
        >
          or sign up with
        </Typography>
      </Divider>
    </Box>

    <Box>
      <Stack mb={3}>
        <CustomFormLabel htmlFor="name" sx={{ color: '#d9f5f1', fontWeight: '600', mb: 1 }}>Name</CustomFormLabel>
        <CustomTextField 
          id="name" 
          variant="outlined" 
          fullWidth 
          placeholder="John Doe"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              '& fieldset': { borderColor: 'rgba(110, 255, 241, 0.16)' },
              '&:hover fieldset': { borderColor: 'rgba(110, 255, 241, 0.3)' },
              '&.Mui-focused fieldset': { borderColor: '#71e7da' },
            },
            '& .MuiOutlinedInput-input': { color: '#d9f5f1' }
          }}
        />
        <CustomFormLabel htmlFor="email" sx={{ color: '#d9f5f1', fontWeight: '600', mb: 1 }}>Email Address</CustomFormLabel>
        <CustomTextField 
          id="email" 
          variant="outlined" 
          fullWidth 
          placeholder="admin@doorstephub.com"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              '& fieldset': { borderColor: 'rgba(110, 255, 241, 0.16)' },
              '&:hover fieldset': { borderColor: 'rgba(110, 255, 241, 0.3)' },
              '&.Mui-focused fieldset': { borderColor: '#71e7da' },
            },
            '& .MuiOutlinedInput-input': { color: '#d9f5f1' }
          }}
        />
        <CustomFormLabel htmlFor="password" sx={{ color: '#d9f5f1', fontWeight: '600', mb: 1 }}>Password</CustomFormLabel>
        <CustomTextField 
          id="password" 
          variant="outlined" 
          fullWidth 
          placeholder="••••••••"
          type="password"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              '& fieldset': { borderColor: 'rgba(110, 255, 241, 0.16)' },
              '&:hover fieldset': { borderColor: 'rgba(110, 255, 241, 0.3)' },
              '&.Mui-focused fieldset': { borderColor: '#71e7da' },
            },
            '& .MuiOutlinedInput-input': { color: '#d9f5f1' }
          }}
        />
      </Stack>
      <Button
        variant="contained"
        size="large"
        fullWidth
        component={Link}
        to="/auth/login"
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
        }}
      >
        Sign Up
      </Button>
    </Box>
    {subtitle}
  </>
);

export default AuthRegister;
