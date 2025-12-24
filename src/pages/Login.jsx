import { useState } from "react";
import { useNavigate, Link as RouterLink } from "react-router-dom";
import {
  Link,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
} from "@mui/material";
import { useAuth } from "../context/AuthContext";

const validationSchema = Yup.object({
  email: Yup.string()
    .email("Enter a valid email")
    .required("Email is required"),
  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
});

const Login = () => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [fpOpen, setFpOpen] = useState(false);
  const [fpEmail, setFpEmail] = useState("");
  const [fpMsg, setFpMsg] = useState("");
  const [fpError, setFpError] = useState("");
  const [fpSubmitting, setFpSubmitting] = useState(false);

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: validationSchema,
    onSubmit: async (values) => {
      try {
        setError("");
        setLoading(true);
        console.log("Attempting to login...");
        const result = await login(values.email, values.password);
        console.log("Login result:", result);

        if (result.success) {
          // Navigate based on user role
          const redirectPath =
            result.user.role === "admin"
              ? "/admin-dashboard"
              : "/user-dashboard";
          console.log("Login successful, navigating to:", redirectPath);
          navigate(redirectPath);
        } else {
          // Show error message from the login function
          setError(result.error || "Failed to sign in. Please try again.");
          console.error("Login failed:", result.error);
        }
      } catch (err) {
        console.error("Login error caught in form submit:", err);
        setError(
          err.message || "Failed to sign in. Please check your credentials."
        );
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <Container maxWidth="xs" sx={{ py: 10 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ mb: 3, textAlign: "center" }}>
          <Typography
            component="h1"
            variant="h4"
            color="primary"
            fontWeight="bold"
          >
            Welcome Back
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Sign in to continue to Raut Estates
          </Typography>
        </Box>

        {error && (
          <Alert
            severity="error"
            sx={{
              width: "100%",
              mb: 2,
              "& .MuiAlert-message": {
                width: "100%",
                textAlign: "center",
              },
            }}
          >
            {error}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={formik.handleSubmit}
          sx={{ width: "100%" }}
        >
          <TextField
            margin="normal"
            required
            fullWidth
            id="email"
            label="Email Address"
            name="email"
            autoComplete="email"
            autoFocus
            value={formik.values.email}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.email && Boolean(formik.errors.email)}
            helperText={formik.touched.email && formik.errors.email}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="password"
            label="Password"
            type="password"
            id="password"
            autoComplete="current-password"
            value={formik.values.password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.password && Boolean(formik.errors.password)}
            helperText={formik.touched.password && formik.errors.password}
            sx={{ mb: 1 }}
          />
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
            <Button
              variant="text"
              onClick={() => {
                setFpEmail(formik.values.email || "");
                setFpMsg("");
                setFpError("");
                setFpOpen(true);
              }}
              sx={{ textTransform: "none", p: 0, minWidth: 0 }}
            >
              <Typography variant="body2" color="primary">
                Forgot password?
              </Typography>
            </Button>
          </Box>
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            sx={{
              mt: 2,
              mb: 3,
              py: 1.5,
              fontSize: "1rem",
              textTransform: "none",
              borderRadius: 2,
              boxShadow: "none",
              "&:hover": {
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
              },
            }}
          >
            {loading ? "Signing in..." : "Sign In"}
          </Button>
          <Box sx={{ textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              Don't have an account?{" "}
              <Link
                component={RouterLink}
                to="/signup"
                color="primary"
                sx={{ fontWeight: 500 }}
              >
                Sign up
              </Link>
            </Typography>
          </Box>
          <Box
            sx={{
              textAlign: "center",
              mt: 3,
              color: "text.secondary",
              fontSize: "0.875rem",
            }}
          >
            <Typography variant="body2" color="inherit">
              Demo Credentials:
            </Typography>
            <Typography variant="body2" color="inherit" sx={{ mt: 0.5 }}>
              Email: test@example.com
            </Typography>
            <Typography variant="body2" color="inherit">
              Password: password123
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Dialog
        open={fpOpen}
        onClose={() => setFpOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Reset your password</DialogTitle>
        <DialogContent dividers>
          {fpMsg ? (
            <Alert severity="success" sx={{ mb: 2 }}>
              {fpMsg}
            </Alert>
          ) : null}
          {fpError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {fpError}
            </Alert>
          ) : null}
          <TextField
            autoFocus
            fullWidth
            label="Email Address"
            type="email"
            value={fpEmail}
            onChange={(e) => setFpEmail(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFpOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={fpSubmitting || !fpEmail}
            onClick={async () => {
              try {
                setFpSubmitting(true);
                setFpMsg("");
                setFpError("");
                const res = await resetPassword(fpEmail);
                if (res.success) {
                  setFpMsg(
                    "Password reset email sent. Please check your inbox."
                  );
                } else {
                  setFpError(res.error || "Failed to send reset email.");
                }
              } finally {
                setFpSubmitting(false);
              }
            }}
          >
            {fpSubmitting ? "Sending..." : "Send Reset Link"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Login;
