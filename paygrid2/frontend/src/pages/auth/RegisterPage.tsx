import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Link,
  InputAdornment,
  IconButton,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  Grid,
  Divider,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Business as BusinessIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useRegisterMutation } from '@/api/authApi';
import { useAuth, useNotification } from '@/hooks';

const registerSchema = z
  .object({
    // Organization details
    organization_name: z.string().min(2, 'Organization name is required'),
    organization_email: z.string().email('Invalid organization email'),
    organization_phone: z.string().optional(),
    organization_address: z.string().optional(),
    organization_city: z.string().optional(),
    organization_state: z.string().optional(),
    tax_id: z.string().optional(),
    rc_number: z.string().optional(),

    // User details
    first_name: z.string().min(2, 'First name is required'),
    last_name: z.string().min(2, 'Last name is required'),
    email: z.string().email('Invalid email address'),
    phone: z.string().optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[a-zA-Z]/, 'Password must contain at least one letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    password_confirmation: z.string(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Passwords do not match',
    path: ['password_confirmation'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

const steps = ['Organization Details', 'Admin Account'];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { success, error: showError } = useNotification();
  const [activeStep, setActiveStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [registerMutation, { isLoading }] = useRegisterMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      organization_name: '',
      organization_email: '',
      organization_phone: '',
      organization_address: '',
      organization_city: '',
      organization_state: '',
      tax_id: '',
      rc_number: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      password: '',
      password_confirmation: '',
    },
  });

  const handleNext = async () => {
    const fieldsToValidate =
      activeStep === 0
        ? ['organization_name', 'organization_email']
        : ['first_name', 'last_name', 'email', 'password', 'password_confirmation'];

    const isValid = await trigger(fieldsToValidate as (keyof RegisterFormData)[]);
    if (isValid) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const onSubmit = async (data: RegisterFormData) => {
    try {
      const response = await registerMutation(data).unwrap();
      if (response.success && response.data) {
        login(response.data.user, response.data.token);
        success('Registration successful! Welcome to PayGrid.');
        navigate('/dashboard');
      } else {
        showError(response.message || 'Registration failed');
      }
    } catch (err) {
      const error = err as { data?: { message?: string; errors?: Record<string, string[]> } };
      if (error.data?.errors) {
        const firstError = Object.values(error.data.errors)[0];
        showError(firstError?.[0] || 'Registration failed');
      } else {
        showError(error.data?.message || 'Registration failed. Please try again.');
      }
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
        py: 4,
      }}
    >
      <Card sx={{ maxWidth: 600, width: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Typography variant="h4" component="h1" fontWeight="bold" color="primary">
              PayGrid
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Create your organization account
            </Typography>
          </Box>

          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          <form onSubmit={handleSubmit(onSubmit)}>
            {activeStep === 0 && (
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <BusinessIcon color="primary" />
                  <Typography variant="h6">Organization Information</Typography>
                </Box>

                <Grid container spacing={2}>
                  <Grid size={12}>
                    <TextField
                      {...register('organization_name')}
                      label="Organization Name"
                      fullWidth
                      required
                      error={!!errors.organization_name}
                      helperText={errors.organization_name?.message}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('organization_email')}
                      label="Organization Email"
                      fullWidth
                      required
                      error={!!errors.organization_email}
                      helperText={errors.organization_email?.message}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('organization_phone')}
                      label="Phone Number"
                      fullWidth
                      error={!!errors.organization_phone}
                      helperText={errors.organization_phone?.message}
                    />
                  </Grid>
                  <Grid size={12}>
                    <TextField
                      {...register('organization_address')}
                      label="Address"
                      fullWidth
                      multiline
                      rows={2}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField {...register('organization_city')} label="City" fullWidth />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField {...register('organization_state')} label="State" fullWidth />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('tax_id')}
                      label="Tax ID (TIN)"
                      fullWidth
                      placeholder="Optional"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('rc_number')}
                      label="RC Number"
                      fullWidth
                      placeholder="Optional"
                    />
                  </Grid>
                </Grid>
              </Box>
            )}

            {activeStep === 1 && (
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <PersonIcon color="primary" />
                  <Typography variant="h6">Admin Account</Typography>
                </Box>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('first_name')}
                      label="First Name"
                      fullWidth
                      required
                      error={!!errors.first_name}
                      helperText={errors.first_name?.message}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('last_name')}
                      label="Last Name"
                      fullWidth
                      required
                      error={!!errors.last_name}
                      helperText={errors.last_name?.message}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('email')}
                      label="Email Address"
                      fullWidth
                      required
                      error={!!errors.email}
                      helperText={errors.email?.message}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('phone')}
                      label="Phone Number"
                      fullWidth
                    />
                  </Grid>
                  <Grid size={12}>
                    <Divider sx={{ my: 1 }} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('password')}
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      fullWidth
                      required
                      error={!!errors.password}
                      helperText={errors.password?.message}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPassword(!showPassword)}
                              edge="end"
                            >
                              {showPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('password_confirmation')}
                      label="Confirm Password"
                      type={showPassword ? 'text' : 'password'}
                      fullWidth
                      required
                      error={!!errors.password_confirmation}
                      helperText={errors.password_confirmation?.message}
                    />
                  </Grid>
                </Grid>
              </Box>
            )}

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
              <Button
                onClick={handleBack}
                disabled={activeStep === 0}
                variant="outlined"
              >
                Back
              </Button>

              {activeStep === steps.length - 1 ? (
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Create Account'
                  )}
                </Button>
              ) : (
                <Button onClick={handleNext} variant="contained">
                  Next
                </Button>
              )}
            </Box>
          </form>

          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Already have an account?{' '}
              <Link component={RouterLink} to="/login">
                Sign in
              </Link>
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
