import { useState, type FormEvent } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import AuthLayout, { Field, OrDivider, primaryButtonClass } from "@/components/AuthLayout";

export const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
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
        description: "Failed to login with Google",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await login(username, password);
      navigate("/portfolio");
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        toast({
          title: "Error",
          description: "Invalid username or password!",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "Please try again!",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading="Welcome back."
      blurb="Your portfolio and open positions are where you left them."
      cardTitle="Log in"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          id="username"
          label="Username"
          type="text"
          autoComplete="username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" disabled={loading} className={primaryButtonClass}>
          {loading ? "Logging in..." : "Log in"}
        </Button>
      </form>

      <OrDivider />

      <div className="flex justify-center">
        <GoogleLogin
          theme="outline"
          size="large"
          shape="rectangular"
          width="320"
          onSuccess={handleGoogleSuccess}
          onError={() =>
            toast({
              title: "Error",
              description: "Google sign-in was cancelled or failed",
              variant: "destructive",
            })
          }
        />
      </div>

      <p className="mt-6 text-center text-[#546A82]">
        Don't have an account?{" "}
        <Link className="font-semibold text-[#0F2238] underline underline-offset-4" to="/register">
          Register
        </Link>
      </p>
    </AuthLayout>
  );
};