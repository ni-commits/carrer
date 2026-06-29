import { useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/providers/AuthProvider";
import { Shield, User, Lock, Mail, Loader2, ArrowRight, Sparkles, ArrowLeft, KeyRound, Check, Send } from "lucide-react";
import { toast } from "sonner";

function getOAuthUrl() {
  const kimiAuthUrl = import.meta.env.VITE_KIMI_AUTH_URL || "https://auth.kimi.ai";
  const appID = import.meta.env.VITE_APP_ID || "demo_app_id";
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${kimiAuthUrl}/api/oauth/authorize`);
  url.searchParams.set("client_id", appID);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "profile");
  url.searchParams.set("state", state);

  return url.toString();
}

type FormView = "login" | "request_access" | "request_sent" | "forgot_email" | "reset_password" | "reset_success";

export default function Login() {
  const navigate = useNavigate();
  const { 
    login, 
    verifyAdminCredentials, 
    resetAdminPassword, 
    adminUsername, 
    adminGmail,
    checkAccessStatus,
    submitAccessRequest,
    accessRequests
  } = useAuth();
  
  const [role, setRole] = useState<UserRole>("user");
  const [formView, setFormView] = useState<FormView>("login");

  // Login form fields
  const [loginIdentifier, setLoginIdentifier] = useState(""); // Email for user, Username for admin
  const [password, setPassword] = useState(""); // Password for admin
  
  // Request access fields
  const [requestName, setRequestName] = useState("");
  const [requestEmail, setRequestEmail] = useState("");

  // Password reset fields
  const [resetGmail, setResetGmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === "user") {
      if (!loginIdentifier) {
        toast.error("Please enter your email");
        return;
      }
      
      // Perform access control status checks
      const status = checkAccessStatus(loginIdentifier);

      if (status === "not_found") {
        toast.error("No access request found for this email. Please request access first.");
        return;
      }
      if (status === "pending") {
        toast.warning("Your access request is pending approval from administrator Nishanth Reddy.");
        return;
      }
      if (status === "rejected") {
        toast.error("Your access request was rejected. Please contact the administrator.");
        return;
      }

      // Look up seeker name
      const req = accessRequests.find(r => r.email === loginIdentifier.trim().toLowerCase());
      const name = req?.name || "Job Seeker";

      try {
        setIsSubmitting(true);
        await login(loginIdentifier, name, "user");
        toast.success(`Successfully logged in as Job Seeker: ${name}`);
        navigate("/");
      } catch (err: any) {
        toast.error(err?.message || "Login failed");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Admin Login
      if (!loginIdentifier) {
        toast.error("Please enter your admin username");
        return;
      }
      if (!password) {
        toast.error("Please enter your password");
        return;
      }

      const isValid = verifyAdminCredentials(loginIdentifier, password);
      if (!isValid) {
        toast.error("Invalid Admin Username or Password");
        return;
      }

      try {
        setIsSubmitting(true);
        await login(
          adminGmail,
          adminUsername,
          "admin",
          "https://api.dicebear.com/7.x/identicon/svg?seed=admin"
        );
        toast.success("Welcome back, Nishanth Reddy!");
        navigate("/");
      } catch (err: any) {
        toast.error(err?.message || "Admin login failed");
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleRequestAccessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestName) {
      toast.error("Please enter your full name");
      return;
    }
    if (!requestEmail) {
      toast.error("Please enter your Gmail or Email ID");
      return;
    }

    try {
      setIsSubmitting(true);
      submitAccessRequest(requestName, requestEmail);
      toast.success("Access request sent to System Administrator!");
      setFormView("request_sent");
    } catch {
      toast.error("Failed to submit access request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyGmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetGmail) {
      toast.error("Please enter your Gmail address");
      return;
    }

    if (resetGmail.trim().toLowerCase() !== adminGmail.toLowerCase()) {
      toast.error("This Gmail ID is not authorized to reset the Admin password.");
      return;
    }

    toast.success("Gmail verified! Please enter your new password.");
    setFormView("reset_password");
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      toast.error("Please enter new password");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    const success = resetAdminPassword(resetGmail, newPassword);
    if (success) {
      toast.success("Password changed successfully!");
      setFormView("reset_success");
      setPassword(""); // Clear old password
    } else {
      toast.error("Failed to reset password. Gmail mismatch.");
    }
  };

  const handleQuickLogin = async (selectedRole: UserRole) => {
    try {
      setIsSubmitting(true);
      if (selectedRole === "admin") {
        setRole("admin");
        setLoginIdentifier(adminUsername);
        await login(
          adminGmail,
          adminUsername,
          "admin",
          "https://api.dicebear.com/7.x/identicon/svg?seed=admin"
        );
        toast.success("Logged in as Admin!");
      } else {
        setRole("user");
        setLoginIdentifier("john@example.com"); // Pre-filled approved user
        await login(
          "john@example.com",
          "John Doe",
          "user"
        );
        toast.success("Logged in as Seeker John Doe!");
      }
      navigate("/");
    } catch (err: any) {
      toast.error("Demo login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1419] mesh-gradient flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[#D4A853]/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-[440px] z-10 flex flex-col gap-6">
        {/* App Logo & Title */}
        <div className="flex flex-col items-center gap-3 text-center mb-2">
          <div className="w-12 h-12 rounded-xl gradient-amber flex items-center justify-center shadow-lg shadow-[#D4A853]/20 hover:scale-105 transition-transform duration-300">
            <span className="text-[#0F1419] font-bold text-xl">CN</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#F0F0F0] tracking-tight">Career Nexus</h1>
            <p className="text-sm text-[#8B949E] mt-1 font-accent italic">AI-Driven Job Optimization Workspace</p>
          </div>
        </div>

        <Card className="bg-[#161B22]/60 backdrop-blur-xl border-[#2D333B] shadow-2xl relative animate-fadeIn">
          
          {formView === "login" && (
            <>
              <CardHeader className="pb-4 text-center">
                <CardTitle className="text-lg text-[#F0F0F0]">Sign In to Workspace</CardTitle>
                <CardDescription className="text-xs text-[#8B949E]">
                  Select your workspace role to begin
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Role Switcher */}
                <div className="grid grid-cols-2 p-1 bg-[#0F1419] border border-[#2D333B] rounded-lg relative">
                  <button
                    type="button"
                    onClick={() => {
                      setRole("user");
                      setLoginIdentifier("");
                    }}
                    className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition-all duration-300 z-10 ${
                      role === "user"
                        ? "bg-[#1A212D] text-[#D4A853] border border-[#D4A853]/30 shadow-md"
                        : "text-[#8B949E] hover:text-[#F0F0F0]"
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    Job Seeker
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRole("admin");
                      setLoginIdentifier("");
                    }}
                    className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition-all duration-300 z-10 ${
                      role === "admin"
                        ? "bg-[#1A212D] text-[#D4A853] border border-[#D4A853]/30 shadow-md"
                        : "text-[#8B949E] hover:text-[#F0F0F0]"
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    System Admin
                  </button>
                </div>

                {/* Login Form */}
                <form onSubmit={handleLogin} className="space-y-4">
                  
                  {role === "user" ? (
                    <>
                      <div className="space-y-1.5 animate-fadeIn">
                        <div className="flex justify-between items-center">
                          <Label htmlFor="email" className="text-xs font-medium text-[#8B949E]">
                            Registered Email ID
                          </Label>
                          <button
                            type="button"
                            onClick={() => setFormView("request_access")}
                            className="text-[10px] text-[#D4A853] hover:underline"
                          >
                            New user? Request access
                          </button>
                        </div>
                        <div className="relative">
                          <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                          <Input
                            id="email"
                            type="email"
                            placeholder="john@example.com"
                            value={loginIdentifier}
                            onChange={(e) => setLoginIdentifier(e.target.value)}
                            className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] placeholder-[#8B949E]/40 focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1.5 animate-fadeIn">
                        <Label htmlFor="username" className="text-xs font-medium text-[#8B949E]">
                          Admin Username / Email
                        </Label>
                        <div className="relative">
                          <User className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                          <Input
                            id="username"
                            type="text"
                            placeholder="Nishanth Reddy"
                            value={loginIdentifier}
                            onChange={(e) => setLoginIdentifier(e.target.value)}
                            className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] placeholder-[#8B949E]/40 focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5 animate-fadeIn">
                        <div className="flex justify-between items-center">
                          <Label htmlFor="pass" className="text-xs font-medium text-[#8B949E]">
                            Admin Password
                          </Label>
                          <button
                            type="button"
                            onClick={() => setFormView("forgot_email")}
                            className="text-[10px] text-[#D4A853] hover:underline"
                          >
                            Forgot Password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                          <Input
                            id="pass"
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] placeholder-[#8B949E]/40 focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full gradient-amber text-[#0F1419] font-bold h-10 hover:shadow-lg hover:shadow-[#D4A853]/10 hover:scale-[1.01] transition-all duration-200 mt-2"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <>
                        Sign In
                        <ArrowRight className="w-4 h-4 ml-1.5" />
                      </>
                    )}
                  </Button>
                </form>

                {/* Quick Demo Access Options */}
                <div className="relative flex items-center justify-center my-4 py-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#2D333B]" />
                  </div>
                  <span className="relative px-3 bg-[#161B22] text-[10px] text-[#8B949E] uppercase tracking-[0.06em]">
                    Quick Demo Access
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin("user")}
                    disabled={isSubmitting}
                    className="p-2.5 rounded-lg border border-[#2D333B] bg-[#0F1419]/30 text-left hover:border-[#D4A853]/40 hover:bg-[#1A212D]/40 transition-all group flex flex-col items-center justify-center text-center"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D4A853]">
                      <Sparkles className="w-3.5 h-3.5 group-hover:animate-bounce" />
                      Quick Seeker Login (Approved)
                    </div>
                    <div className="text-[10px] text-[#8B949E] mt-0.5 font-mono-data">john@example.com</div>
                  </button>
                </div>

                {role === "user" && (
                  <div className="pt-2">
                    <Button
                      variant="outline"
                      className="w-full border-[#2D333B] bg-transparent text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#1A212D]/20 h-10 text-xs font-medium"
                      onClick={() => {
                        window.location.href = getOAuthUrl();
                      }}
                    >
                      Sign in with Kimi Open Account
                    </Button>
                  </div>
                )}
              </CardContent>
            </>
          )}

          {formView === "request_access" && (
            <>
              <CardHeader className="pb-4 text-center">
                <CardTitle className="text-lg text-[#F0F0F0] flex items-center justify-center gap-2">
                  <Send className="w-5 h-5 text-[#D4A853]" />
                  Request Access
                </CardTitle>
                <CardDescription className="text-xs text-[#8B949E]">
                  Enter your details to request workspace entry from Nishanth Reddy
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <form onSubmit={handleRequestAccessSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reqName" className="text-xs font-medium text-[#8B949E]">
                      Full Name
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                      <Input
                        id="reqName"
                        type="text"
                        placeholder="Bruce Wayne"
                        value={requestName}
                        onChange={(e) => setRequestName(e.target.value)}
                        className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reqEmail" className="text-xs font-medium text-[#8B949E]">
                      Email Address
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                      <Input
                        id="reqEmail"
                        type="email"
                        placeholder="bruce@gotham.co"
                        value={requestEmail}
                        onChange={(e) => setRequestEmail(e.target.value)}
                        className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full gradient-amber text-[#0F1419] font-bold h-10 hover:scale-[1.01] transition-all"
                  >
                    Send Request
                  </Button>
                </form>

                <button
                  type="button"
                  onClick={() => setFormView("login")}
                  className="flex items-center justify-center gap-1.5 text-xs text-[#8B949E] hover:text-[#F0F0F0] w-full pt-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </button>
              </CardContent>
            </>
          )}

          {formView === "request_sent" && (
            <>
              <CardHeader className="pb-4 text-center">
                <div className="w-12 h-12 rounded-full bg-[#D4A853]/10 border border-[#D4A853]/30 flex items-center justify-center mx-auto mb-2 animate-bounce">
                  <Check className="w-6 h-6 text-[#D4A853]" />
                </div>
                <CardTitle className="text-lg text-[#F0F0F0]">Access Request Sent!</CardTitle>
                <CardDescription className="text-xs text-[#8B949E]">
                  Your request has been successfully queued for administrator approval.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="bg-[#0F1419]/50 rounded-lg p-4 border border-[#2D333B] text-center text-xs text-[#8B949E] leading-relaxed">
                  Your request is currently <span className="text-[#D4A853] font-bold">PENDING</span>.
                  Once administrator <span className="text-[#F0F0F0] font-semibold">Nishanth Reddy</span> approves your email ID, you will be able to log in immediately.
                </div>

                <Button
                  onClick={() => setFormView("login")}
                  className="w-full gradient-amber text-[#0F1419] font-bold h-10 hover:scale-[1.01] transition-all"
                >
                  Back to Sign In
                </Button>
              </CardContent>
            </>
          )}

          {formView === "forgot_email" && (
            <>
              <CardHeader className="pb-4 text-center">
                <CardTitle className="text-lg text-[#F0F0F0] flex items-center justify-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#D4A853]" />
                  Verify Admin Gmail
                </CardTitle>
                <CardDescription className="text-xs text-[#8B949E]">
                  Enter your admin Gmail account to recover credentials
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <form onSubmit={handleVerifyGmail} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="resetEmail" className="text-xs font-medium text-[#8B949E]">
                      Admin Gmail ID
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                      <Input
                        id="resetEmail"
                        type="email"
                        placeholder="your-gmail-id@gmail.com"
                        value={resetGmail}
                        onChange={(e) => setResetGmail(e.target.value)}
                        className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] placeholder-[#8B949E]/40 focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full gradient-amber text-[#0F1419] font-bold h-10 hover:scale-[1.01] transition-all"
                  >
                    Verify & Continue
                  </Button>
                </form>

                <button
                  type="button"
                  onClick={() => setFormView("login")}
                  className="flex items-center justify-center gap-1.5 text-xs text-[#8B949E] hover:text-[#F0F0F0] w-full pt-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Login
                </button>
              </CardContent>
            </>
          )}

          {formView === "reset_password" && (
            <>
              <CardHeader className="pb-4 text-center">
                <CardTitle className="text-lg text-[#F0F0F0] flex items-center justify-center gap-2">
                  <Lock className="w-5 h-5 text-[#D4A853]" />
                  Enter New Password
                </CardTitle>
                <CardDescription className="text-xs text-[#8B949E]">
                  Create a new secure password for Nishanth Reddy
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="newPass" className="text-xs font-medium text-[#8B949E]">
                      New Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                      <Input
                        id="newPass"
                        type="password"
                        placeholder="New Password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPass" className="text-xs font-medium text-[#8B949E]">
                      Confirm New Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#8B949E]/70" />
                      <Input
                        id="confirmPass"
                        type="password"
                        placeholder="Confirm Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pl-9 bg-[#0F1419]/50 border-[#2D333B] text-[#F0F0F0] focus:border-[#D4A853] focus:ring-[#D4A853]/20 h-10 text-sm rounded-lg"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full gradient-amber text-[#0F1419] font-bold h-10 hover:scale-[1.01] transition-all"
                  >
                    Update Admin Password
                  </Button>
                </form>

                <button
                  type="button"
                  onClick={() => setFormView("login")}
                  className="flex items-center justify-center gap-1.5 text-xs text-[#8B949E] hover:text-[#F0F0F0] w-full pt-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Cancel Reset
                </button>
              </CardContent>
            </>
          )}

          {formView === "reset_success" && (
            <>
              <CardHeader className="pb-4 text-center">
                <div className="w-12 h-12 rounded-full bg-[#3FB950]/10 border border-[#3FB950]/30 flex items-center justify-center mx-auto mb-2 animate-bounce">
                  <Check className="w-6 h-6 text-[#3FB950]" />
                </div>
                <CardTitle className="text-lg text-[#F0F0F0]">Password Reset Success!</CardTitle>
                <CardDescription className="text-xs text-[#8B949E]">
                  Your admin credentials have been successfully updated.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="bg-[#0F1419]/50 rounded-lg p-3 border border-[#2D333B] text-center space-y-1">
                  <div className="text-xs text-[#8B949E]">Login Username:</div>
                  <div className="text-sm font-semibold text-[#F0F0F0]">{adminUsername}</div>
                </div>

                <Button
                  onClick={() => setFormView("login")}
                  className="w-full gradient-amber text-[#0F1419] font-bold h-10 hover:scale-[1.01] transition-all"
                >
                  Back to Sign In
                </Button>
              </CardContent>
            </>
          )}

        </Card>
      </div>
    </div>
  );
}
