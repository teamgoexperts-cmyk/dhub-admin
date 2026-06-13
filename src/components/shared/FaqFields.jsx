import React from 'react';
import { Box, Button, Grid, IconButton, Typography } from '@mui/material';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import CustomTextField from '../forms/theme-elements/CustomTextField';
import CustomFormLabel from '../forms/theme-elements/CustomFormLabel';

const normalizeFaq = (faq = {}) => ({
  question: faq.question || '',
  answer: faq.answer || '',
});

const FaqFields = ({ faqs, setFaqs }) => {
  const items = Array.isArray(faqs) ? faqs.map(normalizeFaq) : [];

  const handleChange = (index, field, value) => {
    setFaqs(items.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq)));
  };

  const handleAdd = () => {
    if (items.length >= 10) return;
    setFaqs([...items, { question: '', answer: '' }]);
  };

  const handleRemove = (index) => {
    setFaqs(items.filter((_, i) => i !== index));
  };

  return (
    <Grid item xs={12}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
        <Box>
          <CustomFormLabel sx={{ mt: 0, mb: 0 }}>FAQs</CustomFormLabel>
          <Typography variant="caption" color="text.secondary">
            {items.length}/10 questions
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="small"
          startIcon={<IconPlus size={16} />}
          onClick={handleAdd}
          disabled={items.length >= 10}
          sx={{
            px: 2,
            fontWeight: 700,
            boxShadow: (theme) => `0 8px 18px ${theme.palette.primary.main}33`,
            '&:hover': {
              boxShadow: (theme) => `0 10px 22px ${theme.palette.primary.main}44`,
            },
          }}
        >
          Add FAQ
        </Button>
      </Box>

      <Grid container spacing={2}>
        {items.map((faq, index) => (
          <React.Fragment key={index}>
            <Grid item xs={12} md={5}>
              <CustomTextField
                fullWidth
                placeholder={`Question ${index + 1}`}
                value={faq.question}
                onChange={(e) => handleChange(index, 'question', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <CustomTextField
                fullWidth
                multiline
                rows={2}
                placeholder={`Answer ${index + 1}`}
                value={faq.answer}
                onChange={(e) => handleChange(index, 'answer', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={1} display="flex" alignItems="center">
              <IconButton color="error" onClick={() => handleRemove(index)} aria-label="Remove FAQ">
                <IconTrash size={18} />
              </IconButton>
            </Grid>
          </React.Fragment>
        ))}
      </Grid>
    </Grid>
  );
};

export default FaqFields;
