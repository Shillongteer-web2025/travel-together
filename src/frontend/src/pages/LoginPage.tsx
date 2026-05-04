import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eye, EyeOff, MapPin, Shield, Star, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";

export function LoginPage() {
  const { isLoggedIn, login, register, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sign in fields
  const [siUsername, setSiUsername] = useState("");
  const [siPassword, setSiPassword] = useState("");

  // Sign up fields
  const [suName, setSuName] = useState("");
  const [suUsername, setSuUsername] = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [suConfirm, setSuConfirm] = useState("");

  useEffect(() => {
    if (!loading && isLoggedIn) navigate("/dashboard");
  }, [isLoggedIn, loading, navigate]);

  const handleSignIn = async () => {
    if (!siUsername.trim() || !siPassword.trim()) {
      toast.error("Please enter your username and password.");
      return;
    }
    setIsSubmitting(true);
    const err = await login(siUsername.trim(), siPassword);
    setIsSubmitting(false);
    if (err) {
      toast.error(err);
    } else {
      toast.success("Welcome back!");
      navigate("/dashboard");
    }
  };

  const handleSignUp = async () => {
    if (!suName.trim() || !suUsername.trim() || !suPassword.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    if (suPassword !== suConfirm) {
      toast.error("Passwords don't match.");
      return;
    }
    if (suPassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setIsSubmitting(true);
    const err = await register(suUsername.trim(), suName.trim(), suPassword);
    setIsSubmitting(false);
    if (err) {
      toast.error(err);
    } else {
      toast.success("Account created! Welcome to Travel Together!");
      navigate("/dashboard");
    }
  };

  const bgColor = "oklch(0.38 0.18 45)";

  return (
    <div className="min-h-screen flex" data-ocid="login.page">
      {/* Left Panel — Desktop Only */}
      <div
        className="hidden lg:flex flex-col justify-between w-1/2 p-12 text-white relative overflow-hidden"
        style={{ background: bgColor }}
      >
        <div
          className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-20"
          style={{
            background: "oklch(0.65 0.2 70)",
            transform: "translate(30%, -30%)",
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-72 h-72 rounded-full opacity-15"
          style={{
            background: "oklch(0.55 0.22 30)",
            transform: "translate(-30%, 30%)",
          }}
        />

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="relative flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-2xl">
            Travel Together
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative space-y-6"
        >
          <h2 className="font-display text-4xl font-bold leading-tight">
            Travel Together,
            <br />
            Travel Safer
          </h2>
          <p className="text-white/75 text-lg">
            Join thousands of travelers sharing rides, costs, and memories
            across every highway in India.
          </p>
          <ul className="space-y-4">
            {[
              {
                icon: <Shield className="w-5 h-5" />,
                text: "Verified profiles and ID-checked travelers",
              },
              {
                icon: <Users className="w-5 h-5" />,
                text: "Find co-travelers on any India route",
              },
              {
                icon: <Star className="w-5 h-5" />,
                text: "Community-rated hosts and drivers",
              },
            ].map((item, i) => (
              <motion.li
                key={item.text}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="flex items-center gap-3 text-white/90"
              >
                <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <span className="text-sm">{item.text}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="relative bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20"
        >
          <p className="text-3xl font-display font-bold">10,000+</p>
          <p className="text-white/75 text-sm mt-1">
            travelers have found companions and saved on travel costs with
            Travel Together
          </p>
        </motion.div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-background">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: bgColor }}
            >
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <span
              className="font-display font-bold text-xl"
              style={{ color: bgColor }}
            >
              Travel Together
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold mb-1">Welcome back</h1>
          <p className="text-muted-foreground text-sm mb-8">
            Sign in to your account or create a new one
          </p>

          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as "signin" | "signup")}
          >
            <TabsList className="w-full mb-6">
              <TabsTrigger
                value="signin"
                className="flex-1"
                data-ocid="login.signin.tab"
              >
                Sign In
              </TabsTrigger>
              <TabsTrigger
                value="signup"
                className="flex-1"
                data-ocid="login.signup.tab"
              >
                Create Account
              </TabsTrigger>
            </TabsList>

            <AnimatePresence mode="wait">
              <TabsContent value="signin" asChild>
                <motion.div
                  key="signin"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="si-username">Username</Label>
                    <Input
                      id="si-username"
                      placeholder="your_username"
                      value={siUsername}
                      onChange={(e) => setSiUsername(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSignIn()}
                      autoComplete="username"
                      data-ocid="login.username.input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="si-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="si-password"
                        type={showPass ? "text" : "password"}
                        placeholder="••••••••"
                        value={siPassword}
                        onChange={(e) => setSiPassword(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSignIn()}
                        autoComplete="current-password"
                        data-ocid="login.password.input"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPass(!showPass)}
                        aria-label={
                          showPass ? "Hide password" : "Show password"
                        }
                      >
                        {showPass ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleSignIn}
                    disabled={isSubmitting}
                    data-ocid="login.primary_button"
                  >
                    {isSubmitting ? "Signing in..." : "Sign In"}
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    New to Travel Together?{" "}
                    <button
                      type="button"
                      className="underline hover:text-foreground"
                      onClick={() => setTab("signup")}
                    >
                      Create an account
                    </button>
                  </p>
                </motion.div>
              </TabsContent>

              <TabsContent value="signup" asChild>
                <motion.div
                  key="signup"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="su-name">Full Name</Label>
                    <Input
                      id="su-name"
                      placeholder="Arjun Mehta"
                      value={suName}
                      onChange={(e) => setSuName(e.target.value)}
                      autoComplete="name"
                      data-ocid="signup.name.input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-username">Username</Label>
                    <Input
                      id="su-username"
                      placeholder="arjun_travels"
                      value={suUsername}
                      onChange={(e) => setSuUsername(e.target.value)}
                      autoComplete="username"
                      data-ocid="signup.username.input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="su-password"
                        type={showConfirm ? "text" : "password"}
                        placeholder="Create a strong password (min. 6 chars)"
                        value={suPassword}
                        onChange={(e) => setSuPassword(e.target.value)}
                        autoComplete="new-password"
                        data-ocid="signup.password.input"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowConfirm(!showConfirm)}
                        aria-label={
                          showConfirm ? "Hide password" : "Show password"
                        }
                      >
                        {showConfirm ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-confirm">Confirm Password</Label>
                    <Input
                      id="su-confirm"
                      type="password"
                      placeholder="Repeat your password"
                      value={suConfirm}
                      onChange={(e) => setSuConfirm(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSignUp()}
                      autoComplete="new-password"
                      data-ocid="signup.confirm_password.input"
                    />
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleSignUp}
                    disabled={isSubmitting}
                    data-ocid="signup.submit_button"
                  >
                    {isSubmitting ? "Creating account..." : "Create Account"}
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    By creating an account, you agree to our Terms of Service.
                  </p>
                </motion.div>
              </TabsContent>
            </AnimatePresence>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
}
