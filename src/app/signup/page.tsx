"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/supabase/auth-context";
import { Leaf, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const { signUp, signInWithGoogle } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signUp(email, password, name);
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      setSuccess(true);
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Leaf size={32} className="text-primary fill-primary-light" />
          </div>
          <h1 className="text-2xl font-bold text-primary-dark font-heading">
            Check your email!
          </h1>
          <p className="mt-2 text-neutral-dark/60">
            We&apos;ve sent a confirmation link to <strong>{email}</strong>.
            Click it to activate your account and start lending!
          </p>
          <Link href="/login">
            <Button variant="primary" className="mt-6">
              Go to Sign In
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
            <Leaf size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-primary-dark font-heading">
            Join Lendly
          </h1>
          <p className="text-sm text-neutral-dark/50 mt-1">
            Start lending and borrowing today
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-error/10 border border-error/20 px-4 py-3 text-sm text-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="name"
            label="Full Name"
            type="text"
            placeholder="Jordan Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            id="email"
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            id="password"
            label="Password"
            type="password"
            placeholder="Create a password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {/* Sustainability note */}
          <div className="flex items-center gap-2 rounded-xl bg-primary/5 px-4 py-3 text-sm text-primary">
            <Leaf size={16} className="fill-primary-light shrink-0" />
            <span>
              You&apos;ll start earning <strong>LeafPoints</strong> with your
              first rental!
            </span>
          </div>

          <Button
            variant="accent"
            size="lg"
            className="w-full"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              "Create Account"
            )}
          </Button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="flex-1 h-px bg-neutral-dark/10" />
          <span className="text-xs text-neutral-dark/40">or</span>
          <div className="flex-1 h-px bg-neutral-dark/10" />
        </div>

        {/* Google sign up */}
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={signInWithGoogle}
        >
          Continue with Google
        </Button>

        <p className="mt-6 text-center text-sm text-neutral-dark/50">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
