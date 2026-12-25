import { useState, type FormEvent } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import AuthLayout, { Field, OrDivider, primaryButtonClass } from "@/components/AuthLayout";

export const Register = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    try {
      if (!response.credential) throw new Error("No credential");
      await loginWithGoogle(response.credential);
      navigate("/portfolio");
    } catch {
      toast({
        title: "Error",
        description: "Failed to sign up with Google",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (password.length < 8) {
      toast({
        title: "Error",
        description: "Password must be at least 8 characters",
        variant: "destructive",
      });
      return;
    }
    if (password !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      });
      return;
    }
    try {
      setLoading(true);
      await register(username, password, email.trim());
      navigate("/portfolio");
      toast({
        title: "Success",
        description: "Account created. Welcome!",
      });
    } catch (error) {
      // Handle the error response from the API
      const errorMessage =
        (axios.isAxiosError(error) && error.response?.data?.error) ||
        (error instanceof Error && error.message) ||
        "Registration failed";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading="Get your virtual cash in under a minute."
      blurb="Create an account, get a practice balance, and place your first trade. Nothing here uses real money."
      cardTitle="Create your account"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          id="username"
          label="Username"
          type="text"
          autoComplete="username"
          required
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9_.\-]{3,30}"
          title="3-30 characters: letters, numbers, . _ -"
          hint="3-30 characters: letters, numbers, . _ -"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          hint="Use your own email address."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 8 characters."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Field
          id="confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <Button type="submit" disabled={loading} className={primaryButtonClass}>
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <OrDivider />

      <div className="flex justify-center">
        <GoogleLogin
          text="signup_with"
          theme="outline"
          size="large"
          shape="rectangular"
          width="320"
          onSuccess={handleGoogleSuccess}
          onError={() =>
            toast({
              title: "Error",
              description: "Google sign-up was cancelled or failed",
              variant: "destructive",
            })
          }
        />
      </div>

      <p className="mt-6 text-center text-[#546A82]">
        Already have an account?{" "}
        <Link className="font-semibold text-[#0F2238] underline underline-offset-4" to="/login">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
};