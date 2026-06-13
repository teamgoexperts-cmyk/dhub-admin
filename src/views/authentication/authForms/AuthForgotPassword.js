import React, { useState } from 'react';
import { Button, Stack } from '@mui/material';
import { Link, useNavigate } from 'react-router';
import CustomTextField from '../../theme-elements/CustomTextField';
import CustomFormLabel from '../../theme-elements/CustomFormLabel';
import { toast, ToastContainer } from 'react-toastify';
import { URLS } from '../../../Url';
import axios from 'axios';

const AuthForgotPassword = () => {
  const [form, setForm] = useState({ email: '' });
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const formSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(URLS.ForgetPassword, { email: form.email });
      if (res.status === 200) {
        localStorage.setItem('_id', res.data.userInfo);
        toast.success('Verification code sent to your email');
        navigate('/auth/two-steps');
      }
    } catch (error) {
      if (error.response?.status === 400) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Something went wrong');
      }
    }
  };

  return (
    <>
      <form
        onSubmit={(e) => {
          formSubmit(e);
        }}
      >
        <Stack mt={4} spacing={2}>
          <CustomFormLabel htmlFor="reset-email" sx={{ color: '#d9f5f1', fontWeight: '600', mb: 1 }}>Email Address</CustomFormLabel>
          <CustomTextField
            fullWidth
            name="email"
            id="reset-email"
            variant="outlined"
            value={form.email}
            type="email"
            onChange={handleChange}
            placeholder="admin@doorstephub.com"
            required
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
          <Button 
            variant="contained" 
            size="large" 
            fullWidth 
            type="submit"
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
            Send Reset Link
          </Button>
          <Button 
            size="large" 
            fullWidth 
            component={Link} 
            to="/auth/login"
            sx={{
              color: '#71e7da',
              textTransform: 'none',
              fontWeight: '600',
              '&:hover': {
                color: '#fff',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
              }
            }}
          >
            Back to Login
          </Button>
        </Stack>
      </form>
      <ToastContainer />
    </>
  );
};

export default AuthForgotPassword;
