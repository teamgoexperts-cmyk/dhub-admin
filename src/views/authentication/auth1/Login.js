import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import PageContainer from 'src/components/container/PageContainer';
import AuthLogin from '../authForms/AuthLogin';

const Login = () => (
  <PageContainer title="Login" description="this is Login page">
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
      {/* Subtle decorative background elements */}
      <Box
        sx={{
          position: 'absolute',
          top: '20%',
          right: '-5%',
          width: '300px',
          height: '300px',
          background: 'radial-gradient(circle, rgba(24, 197, 188, 0.05) 0%, transparent 70%)',
          borderRadius: '50%',
          filter: 'blur(40px)',
          zIndex: 0,
        }}
      />
      
      <Box sx={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '450px', p: 3 }}>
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
              Welcome to D-Hub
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
              Your Admin Dashboard
            </Typography>
          </Box>

          <AuthLogin />
        </Card>
      </Box>
    </Box>
  </PageContainer>
);

export default Login;
