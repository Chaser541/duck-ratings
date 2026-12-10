import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "./supabase";

export default function EmailLogin({ onUserChange }) {
  const [email, setEmail] = useState("");
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      onUserChange?.(null);
      return;
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setMessage(error.message);
        setUser(null);
        onUserChange?.(null);
        return;
      }

      setUser(data.session?.user ?? null);
      onUserChange?.(data.session?.user ?? null);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        onUserChange?.(session?.user ?? null);
      });

    return () => listener.subscription.unsubscribe();
  }, [onUserChange]);

  async function sendLink(event) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail.endsWith("@uoregon.edu")) {
      setMessage(
        "Only University of Oregon email addresses are allowed."
      );
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setMessage("Email sign-in is unavailable until Supabase is configured.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
          shouldCreateUser: true,
        },
      });

      if (error) {
        setMessage(error.message);
      } else {
        setMessage("Check your email for your sign-in link.");
      }
    } catch (error) {
      setMessage(error?.message || "Could not contact Supabase. Check the project configuration.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    onUserChange?.(null);
  }

  if (user) {
    return (
      <div className="rounded-xl border bg-white p-5">
        <p className="font-bold text-[#154733]">
          Signed in as {user.email}
        </p>

        <button
          onClick={signOut}
          className="mt-3 rounded-lg bg-[#154733] px-4 py-2 text-white"
        >
          Sign Out
        </button>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="rounded-xl border bg-white p-5">
        <h2 className="text-xl font-bold text-[#154733]">
          Sign In to Duck Ratings
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Email sign-in is unavailable until the Supabase environment variables are configured.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={sendLink}
      className="rounded-xl border bg-white p-5"
    >
      <h2 className="text-xl font-bold text-[#154733]">
        Sign In to Duck Ratings
      </h2>

      <p className="mt-2 text-sm text-slate-600">
        Enter your email to receive a secure sign-in link.
        No password required.
      </p>

      <input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Your email address"
        className="mt-4 w-full rounded-lg border p-3"
      />

      <button
        type="submit"
        disabled={loading}
        className="mt-4 rounded-lg bg-[#154733] px-5 py-3 font-bold text-white"
      >
        {loading ? "Sending..." : "Send Sign-In Link"}
      </button>

      {message && (
        <p className="mt-3 text-sm">{message}</p>
      )}
    </form>
  );
}