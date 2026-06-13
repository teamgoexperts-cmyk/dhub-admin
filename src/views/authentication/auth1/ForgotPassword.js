import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import PageContainer from 'src/components/container/PageContainer';
import AuthForgotPassword from '../authForms/AuthForgotPassword';

const ForgotPassword = () => (
  <PageContainer title="Forgot Password" description="this is Forgot Password page">
    <Box
      sx={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at top left, rgba(24, 197, 188, 0.15), transparent 35%), linear-gradient(180deg, #0b2b34 0%, #0f2028 48%, #0b141a 100%)',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '480px', p: 3 }}>
        <Card
          elevation={0}
          sx={{
            p: { xs: 3, sm: 5 },
            borderRadius: '24px',
            backgroundColor: '#0f2028',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          }}
        >
          <Box mb={4} display="flex" flexDirection="column" alignItems="center">
            <Typography
              variant="h3"
              fontWeight="800"
              sx={{
                color: '#fff',
                mb: 1,
                letterSpacing: '-0.02em',
                textAlign: 'center',
              }}
            >
              Reset Password
            </Typography>
            <Typography
              variant="subtitle1"
              sx={{
                color: '#d9f5f1',
                opacity: 0.7,
                fontWeight: '500',
                textAlign: 'center',
              }}
            >
              Enter your email to receive a reset link
            </Typography>
          </Box>

          <AuthForgotPassword />
        </Card>
      </Box>
    </Box>
  </PageContainer>
);

export default ForgotPassword;
