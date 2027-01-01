"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Lock,
  RefreshCw,
  LogOut,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Mail,
  User,
  AtSign,
  Users,
  Trophy,
  Clock,
  KeyRound,
} from "lucide-react";
import { PixelGridBackground } from "./PixelGridBackground";
import { TwinBotsMascot } from "./TwinBotsMascot";
import { StoryCard } from "./StoryCard";
import { TwinChat } from "./TwinChat";
import { validateAdypuEmail } from "@/lib/validation";

interface StudentInfo {
  email: string;
  fullName: string;
  contactHandle: string | null;
}

interface EntryInfo {
  prefix: string;
  number: string;
  twinCode: string;
  status: "waiting" | "matched";
  createdAt: string;
  matchedAt: string | null;
}

interface PartnerInfo {
  fullName: string;
  email: string;
  contactHandle: string | null;
}

interface StatsInfo {
  totalEntries: number;
  matchedPairs: number;
  waitingCount: number;
}

interface BoardMatchedPair {
  position: number;
  twinCode: string;
  matchedAt: string | null;
  twins: Array<{
    fullName: string;
    email: string;
    contactHandle: string | null;
  }>;
}

interface BoardWaitingItem {
  position: number;
  fullName: string;
  email: string;
  twinCode: string;
  createdAt: string;
}

interface BoardStudentItem {
  position: number;
  fullName: string;
  email: string;
  twinCode: string;
  status: "waiting" | "matched";
  createdAt: string;
}

interface BoardData {
  matchedPairs: BoardMatchedPair[];
  waitingList: BoardWaitingItem[];
  allStudents: BoardStudentItem[];
}

type Step = "loading" | "email" | "otp" | "code" | "waiting" | "matched";
type BoardTab = "all" | "matched" | "waiting";

export function TechTwinApp() {
  const [step, setStep] = useState<Step>("loading");
  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [entry, setEntry] = useState<EntryInfo | null>(null);
  const [partner, setPartner] = useState<PartnerInfo | null>(null);
  const [stats, setStats] = useState<StatsInfo>({
    totalEntries: 0,
    matchedPairs: 0,
    waitingCount: 0,
  });
  const [board, setBoard] = useState<BoardData>({
    matchedPairs: [],
    waitingList: [],
    allStudents: [],
  });
  const [boardTab, setBoardTab] = useState<BoardTab>("all");

  // Form states
  const [otpEnabled, setOtpEnabled] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [contactHandle, setContactHandle] = useState("");
  const [otp, setOtp] = useState("");

  const [prefix, setPrefix] = useState("");
  const [codeNumber, setCodeNumber] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStatsAndBoard = useCallback(async () => {
    try {
      const [statsRes, boardRes] = await Promise.all([
        fetch("/api/stats", { cache: "no-store" }),
        fetch("/api/board", { cache: "no-store" }),
      ]);
      if (statsRes.ok) {
        setStats((await statsRes.json()) as StatsInfo);
      }
      if (boardRes.ok) {
        setBoard((await boardRes.json()) as BoardData);
      }
    } catch {
      // ignore background fetch errors
    }
  }, []);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) {
        setStep("email");
        return;
      }
      const data = (await res.json()) as {
        authenticated: boolean;
        student: StudentInfo | null;
        entry: EntryInfo | null;
        partner: PartnerInfo | null;
      };

      if (!data.authenticated || !data.student) {
        setStep("email");
        return;
      }

      setStudent(data.student);
      setEntry(data.entry);
      setPartner(data.partner);

      if (!data.entry) {
        setStep("code");
      } else if (data.entry.status === "matched") {
        setStep("matched");
      } else {
        setStep("waiting");
      }
    } catch {
      setStep("email");
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { otpEnabled: false }))
      .then((d: { otpEnabled?: boolean }) => setOtpEnabled(Boolean(d.otpEnabled)))
      .catch(() => setOtpEnabled(false));
    fetchSession();
    fetchStatsAndBoard();
  }, [fetchSession, fetchStatsAndBoard]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const emailCheck = validateAdypuEmail(email);
    if (!emailCheck.ok) {
      setError(emailCheck.error);
      return;
    }

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    setSubmitting(true);
    try {
      if (otpEnabled) {
        const res = await fetch("/api/auth/request-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: emailCheck.email,
            contactHandle: contactHandle.trim(),
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          email?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Unable to send OTP email.");
          return;
        }
        setEmail(data.email ?? emailCheck.email);
        setOtp("");
        setStep("otp");
        return;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: emailCheck.email,
          contactHandle: contactHandle.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        student?: StudentInfo;
        entry?: EntryInfo | null;
        partner?: PartnerInfo | null;
      };

      if (!res.ok) {
        setError(data.error ?? "Unable to continue. Please check your details.");
        return;
      }

      setStudent(data.student ?? null);
      setEntry(data.entry ?? null);
      setPartner(data.partner ?? null);

      if (!data.entry) {
        setStep("code");
      } else if (data.entry.status === "matched") {
        setStep("matched");
      } else {
        setStep("waiting");
      }
      fetchStatsAndBoard();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanOtp = otp.trim().replace(/\D/g, "");
    if (cleanOtp.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: cleanOtp }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        student?: StudentInfo;
        entry?: EntryInfo | null;
        partner?: PartnerInfo | null;
      };

      if (!res.ok) {
        setError(data.error ?? "Invalid verification code.");
        return;
      }

      setStudent(data.student ?? null);
      setEntry(data.entry ?? null);
      setPartner(data.partner ?? null);
      setOtp("");

      if (!data.entry) {
        setStep("code");
      } else if (data.entry.status === "matched") {
        setStep("matched");
      } else {
        setStep("waiting");
      }
      fetchStatsAndBoard();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleOpenConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanPrefix = prefix.trim().toUpperCase().replace(/[^A-Z]/g, "");
    const cleanNumber = codeNumber.trim().replace(/\D/g, "");

    if (cleanPrefix.length < 2) {
      setError("Enter at least 2 CAPITAL letters (A–Z only).");
      return;
    }
    if (cleanNumber.length < 2 || cleanNumber.length > 4) {
      setError("Enter a 2 to 4 digit number.");
      return;
    }
    setPrefix(cleanPrefix);
    setCodeNumber(cleanNumber);
    setShowConfirm(true);
  }

  async function handleSubmitCode() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/twin/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefix, number: codeNumber }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        matched?: boolean;
        entry?: EntryInfo;
        partner?: PartnerInfo | null;
      };

      setShowConfirm(false);

      if (!res.ok) {
        setError(data.error ?? "Unable to lock your Twin Code.");
        if (data.entry) {
          setEntry(data.entry);
          setStep(data.entry.status === "matched" ? "matched" : "waiting");
        }
        return;
      }

      if (data.entry) {
        setEntry(data.entry);
      }
      setPartner(data.partner ?? null);
      setStep(data.matched ? "matched" : "waiting");
      fetchStatsAndBoard();
    } catch {
      setShowConfirm(false);
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshStatus() {
    setRefreshing(true);
    await Promise.all([fetchSession(), fetchStatsAndBoard()]);
    setTimeout(() => setRefreshing(false), 350);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setStudent(null);
    setEntry(null);
    setPartner(null);
    setError(null);
    setPrefix("");
    setCodeNumber("");
    setStep("email");
  }

  const previewPrefix = prefix.trim().toUpperCase().replace(/[^A-Z]/g, "") || "WORD";
  const previewNumber = codeNumber.trim().replace(/\D/g, "") || "000";
  const previewCode = `${previewPrefix}-${previewNumber}`;

  const emailTrimmed = email.trim().toLowerCase();
  const isEmailDomainWrong =
    emailTrimmed.includes("@") && !emailTrimmed.endsWith("@adypu.edu.in");

  return (
    <main className="relative min-h-screen w-full overflow-hidden">
      <PixelGridBackground />

      {/* Top minimal bar when signed in */}
      {student && step !== "loading" && (
        <header className="relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between px-5 pt-5">
          <div className="truncate text-xs text-[#9ca6c0]">
            <span className="font-medium text-white/90">{student.fullName}</span>
            <span className="mx-1.5 opacity-40">•</span>
            <span className="opacity-80">{student.email}</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-[#b8c1d8] transition hover:border-white/25 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </header>
      )}

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center px-5 py-12">
        {/* Hero Chrome Pixel-Bot Mascot Duo */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="mb-4"
        >
          <TwinBotsMascot matched={step === "matched"} />
        </motion.div>

        <AnimatePresence mode="wait">
          {step === "loading" && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-6 text-center text-sm uppercase tracking-widest text-[#9aa5c4]"
            >
              Loading TechTwin...
            </motion.div>
          )}

          {/* STEP 1: STUDENT PROFILE + STRICT @adypu.edu.in EMAIL (NO OTP) */}
          {step === "email" && (
            <motion.section
              key="email"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="flex w-full flex-col items-center text-center"
            >
              <p className="font-display text-xs font-medium uppercase tracking-[0.28em] text-[#d4d6e2]">
                FIND YOUR TECH TWIN
              </p>
              <h1 className="twin-code-gradient mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl">
                TECH TWIN
              </h1>
              <p className="mt-2.5 max-w-sm text-sm text-[#c4cada]">
                Enter your <span className="font-medium text-white">@adypu.edu.in</span> college email to lock your Twin Code and find your match.
              </p>

              <form
                onSubmit={handleLogin}
                className="glass-panel mt-7 w-full max-w-md rounded-2xl p-6 text-left shadow-2xl"
              >
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#aeb7cf]"
                    >
                      <User className="h-3.5 w-3.5 text-[#7aa2ff]" />
                      Full Name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="glass-input w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/30"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="mb-1.5 flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[#aeb7cf]"
                    >
                      <span className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-[#7aa2ff]" />
                        College Email ID
                      </span>
                      <span className="text-[10px] tracking-normal text-[#7aa2ff]/90">
                        @adypu.edu.in only
                      </span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e26bxxxxxxx@adypu.edu.in"
                      className={`glass-input w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/30 ${
                        isEmailDomainWrong ? "!border-rose-400/70" : ""
                      }`}
                    />
                    {isEmailDomainWrong && (
                      <p className="mt-1.5 text-xs text-rose-300">
                        Strictly restricted to <span className="font-semibold">@adypu.edu.in</span> emails.
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contactHandle"
                      className="mb-1.5 flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[#aeb7cf]"
                    >
                      <span className="flex items-center gap-1.5">
                        <AtSign className="h-3.5 w-3.5 text-[#7aa2ff]" />
                        Instagram or Phone
                      </span>
                      <span className="text-[10px] tracking-normal text-white/40">
                        Optional
                      </span>
                    </label>
                    <input
                      id="contactHandle"
                      type="text"
                      value={contactHandle}
                      onChange={(e) => setContactHandle(e.target.value)}
                      placeholder="@instagram or WhatsApp number"
                      className="glass-input w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/30"
                    />
                  </div>
                </div>

                {error && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || isEmailDomainWrong}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#07070c] transition hover:bg-[#e5eeff] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? otpEnabled
                      ? "Sending OTP..."
                      : "Continuing..."
                    : otpEnabled
                      ? "Send Verification OTP"
                      : "Continue to Twin Code"}
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[11px] text-[#8d97b3]">
                  <Lock className="h-3 w-3" />
                  One Twin Code per @adypu.edu.in email ID.
                </p>
              </form>
            </motion.section>
          )}

          {/* STEP 1B: 6-DIGIT EMAIL OTP VERIFICATION (auto-enabled when SMTP is configured) */}
          {step === "otp" && (
            <motion.section
              key="otp"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="flex w-full flex-col items-center text-center"
            >
              <p className="font-display text-xs font-medium uppercase tracking-[0.28em] text-[#d4d6e2]">
                EMAIL VERIFICATION
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                Check your inbox
              </h2>
              <p className="mt-2 text-sm text-[#c4cada]">
                We sent a 6-digit OTP to{" "}
                <span className="font-medium text-white">{email}</span>
              </p>

              <form
                onSubmit={handleVerifyOtp}
                className="glass-panel mt-7 w-full max-w-md rounded-2xl p-6 text-left shadow-2xl"
              >
                <label
                  htmlFor="otp"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#aeb7cf]"
                >
                  <KeyRound className="h-3.5 w-3.5 text-[#7aa2ff]" />
                  6-Digit Code
                </label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="• • • • • •"
                  className="glass-input w-full rounded-xl px-4 py-3.5 text-center font-display text-2xl font-bold tracking-[0.45em] text-white placeholder:tracking-[0.25em] placeholder:text-white/25"
                />

                {error && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || otp.length !== 6}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#07070c] transition hover:bg-[#e5eeff] disabled:opacity-50"
                >
                  {submitting ? "Verifying..." : "Verify & Continue"}
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("email");
                  }}
                  className="mt-3 w-full text-center text-xs text-[#9aa5c4] transition hover:text-white"
                >
                  Use a different email / resend OTP
                </button>
              </form>
            </motion.section>
          )}

          {/* STEP 2: TWO-STEP TWIN CODE ENTRY (CAPITAL LETTERS ONLY, NO PRESETS) */}
          {step === "code" && (
            <motion.section
              key="code"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="flex w-full flex-col items-center text-center"
            >
              <p className="font-display text-xs font-medium uppercase tracking-[0.28em] text-[#d4d6e2]">
                YOUR TWIN CODE
              </p>

              {/* Live poster preview of the Twin Code */}
              <h2 className="twin-code-gradient mt-2 font-display text-5xl font-bold tracking-[-0.02em] sm:text-6xl">
                {previewCode}
              </h2>
              <p className="mt-2 text-sm text-[#c4cada]">
                Enter your code word in CAPITAL letters, then the number.
              </p>

              <form
                onSubmit={handleOpenConfirm}
                className="glass-panel mt-6 w-full max-w-md rounded-2xl p-6 text-left shadow-2xl"
              >
                {/* Capital letters input */}
                <div>
                  <label
                    htmlFor="prefix"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#aeb7cf]"
                  >
                    1. Code Word (CAPITAL LETTERS ONLY)
                  </label>
                  <input
                    id="prefix"
                    type="text"
                    required
                    maxLength={16}
                    value={prefix}
                    onChange={(e) =>
                      setPrefix(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))
                    }
                    placeholder="CAPITAL LETTERS"
                    className="glass-input w-full rounded-xl px-4 py-3 font-display text-lg font-bold uppercase tracking-[0.12em] text-white placeholder:text-white/25"
                  />
                </div>

                {/* Number input */}
                <div className="mt-5">
                  <label
                    htmlFor="codeNumber"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#aeb7cf]"
                  >
                    2. Twin Number (2–4 digits)
                  </label>
                  <input
                    id="codeNumber"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={4}
                    value={codeNumber}
                    onChange={(e) =>
                      setCodeNumber(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="000"
                    className="glass-input w-full rounded-xl px-4 py-3 font-display text-lg font-bold tracking-[0.2em] text-white placeholder:text-white/25"
                  />
                </div>

                {error && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#07070c] transition hover:bg-[#e5eeff] active:scale-[0.99]"
                >
                  Lock Twin Code
                  <Lock className="h-4 w-4" />
                </button>
              </form>
            </motion.section>
          )}

          {/* STEP 3A: WAITING POSTER VIEW */}
          {step === "waiting" && entry && (
            <motion.section
              key="waiting"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="flex w-full flex-col items-center text-center"
            >
              <p className="font-display text-xs font-medium uppercase tracking-[0.3em] text-[#d4d6e2] sm:text-sm">
                YOUR TWIN CODE
              </p>

              <h1 className="twin-code-gradient mt-3 font-display text-[54px] font-bold leading-none tracking-[-0.02em] sm:text-[72px]">
                {entry.twinCode}
              </h1>

              <p className="mt-4 text-base text-[#dce0ec] sm:text-lg">
                Someone in your batch has this exact code.
              </p>

              <p className="mt-8 font-display text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                Share and find your Tech Twin.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#7aa2ff]/30 bg-[#7aa2ff]/10 px-4 py-1.5 text-xs font-medium text-[#c5d8ff]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#7aa2ff]" />
                Waiting for your twin to enter {entry.twinCode}
              </div>

              <div className="mt-7">
                <StoryCard twinCode={entry.twinCode} matched={false} />
              </div>

              <button
                type="button"
                onClick={handleRefreshStatus}
                disabled={refreshing}
                className="mt-5 inline-flex items-center gap-1.5 text-xs text-[#9aa5c4] transition hover:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                Refresh status &amp; board
              </button>
            </motion.section>
          )}

          {/* STEP 3B: MATCHED REVEAL VIEW */}
          {step === "matched" && entry && (
            <motion.section
              key="matched"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45 }}
              className="flex w-full flex-col items-center text-center"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#a9edd0]/35 bg-[#a9edd0]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#c7f9e3]">
                <Sparkles className="h-3.5 w-3.5" />
                Tech Twin Matched
              </div>

              <h1 className="twin-code-gradient mt-4 font-display text-[54px] font-bold leading-none tracking-[-0.02em] sm:text-[72px]">
                {entry.twinCode}
              </h1>

              <p className="mt-3 text-base text-[#dce0ec]">
                You and your batchmate entered the exact same code!
              </p>

              {/* Partner reveal card */}
              {partner && (
                <div className="glass-panel mt-7 w-full max-w-md rounded-2xl border-[#a9edd0]/25 p-6 text-left shadow-2xl">
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#a9edd0]">
                    <CheckCircle2 className="h-4 w-4" />
                    Your Tech Twin
                  </div>

                  <p className="font-display text-2xl font-bold text-white">
                    {partner.fullName}
                  </p>
                  <p className="mt-1 text-sm text-[#c4d2f0]">{partner.email}</p>

                  {partner.contactHandle && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/90">
                      <AtSign className="h-3.5 w-3.5 text-[#7aa2ff]" />
                      {partner.contactHandle}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-7">
                <StoryCard
                  twinCode={entry.twinCode}
                  matched={true}
                  studentName={student?.fullName}
                  partnerName={partner?.fullName}
                />
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* LIVE POSITIONS & BATCH BOARD (shows everyone and their position) */}
        <section className="glass-panel relative z-10 mt-12 w-full rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Batch Positions
              </h2>
              <p className="text-xs text-[#9aa5c4]">
                {stats.totalEntries} joined • {stats.matchedPairs} matched{" "}
                {stats.matchedPairs === 1 ? "pair" : "pairs"} • {stats.waitingCount} waiting
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshStatus}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#c5cee6] transition hover:border-[#7aa2ff]/50 hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* Tabs */}
          <div className="mt-4 flex gap-2 border-b border-white/10 pb-3">
            <button
              type="button"
              onClick={() => setBoardTab("all")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                boardTab === "all"
                  ? "bg-white text-[#07070c]"
                  : "bg-white/[0.04] text-[#aeb7cf] hover:text-white"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              All ({board.allStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setBoardTab("matched")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                boardTab === "matched"
                  ? "bg-[#a9edd0] text-[#07070c]"
                  : "bg-white/[0.04] text-[#aeb7cf] hover:text-white"
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              Matched ({board.matchedPairs.length})
            </button>
            <button
              type="button"
              onClick={() => setBoardTab("waiting")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                boardTab === "waiting"
                  ? "bg-[#7aa2ff] text-[#07070c]"
                  : "bg-white/[0.04] text-[#aeb7cf] hover:text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Waiting ({board.waitingList.length})
            </button>
          </div>

          {/* Tab content */}
          <div className="mt-4 space-y-2.5">
            {boardTab === "all" && (
              <>
                {board.allStudents.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#8d97b3]">
                    No entries yet — be the first to lock your Twin Code!
                  </p>
                ) : (
                  board.allStudents.map((item) => (
                    <div
                      key={`${item.email}-${item.position}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-3.5 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] font-display text-xs font-bold text-[#c7d9ff]">
                          #{item.position}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {item.fullName}
                          </p>
                          <p className="truncate text-[11px] text-[#9aa5c4]">
                            {item.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs font-bold tracking-wider text-white/90">
                          {item.twinCode}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            item.status === "matched"
                              ? "border border-[#a9edd0]/40 bg-[#a9edd0]/15 text-[#c7f9e3]"
                              : "border border-[#7aa2ff]/35 bg-[#7aa2ff]/12 text-[#c5d8ff]"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {boardTab === "matched" && (
              <>
                {board.matchedPairs.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#8d97b3]">
                    No matched Tech Twin pairs yet.
                  </p>
                ) : (
                  board.matchedPairs.map((pair) => (
                    <div
                      key={pair.twinCode}
                      className="rounded-xl border border-[#a9edd0]/25 bg-[#a9edd0]/[0.05] px-4 py-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[#c7f9e3]">
                          <Trophy className="h-3.5 w-3.5" />
                          Pair #{pair.position}
                        </span>
                        <span className="twin-code-gradient font-display text-sm font-bold tracking-wider">
                          {pair.twinCode}
                        </span>
                      </div>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {pair.twins.map((twin) => (
                          <div
                            key={twin.email}
                            className="rounded-lg bg-black/25 px-3 py-2 text-xs"
                          >
                            <p className="font-semibold text-white">{twin.fullName}</p>
                            <p className="truncate text-[#9aa5c4]">{twin.email}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {boardTab === "waiting" && (
              <>
                {board.waitingList.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#8d97b3]">
                    Nobody is waiting right now.
                  </p>
                ) : (
                  board.waitingList.map((item) => (
                    <div
                      key={item.email}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-3.5 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#7aa2ff]/15 font-display text-xs font-bold text-[#c5d8ff]">
                          #{item.position}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {item.fullName}
                          </p>
                          <p className="truncate text-[11px] text-[#9aa5c4]">
                            {item.email}
                          </p>
                        </div>
                      </div>
                      <span className="font-display text-xs font-bold tracking-wider text-[#c5d8ff]">
                        {item.twinCode}
                      </span>
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Confirmation modal before permanently locking Twin Code */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              className="glass-panel w-full max-w-sm rounded-2xl border-white/15 bg-[#0c0e18]/95 p-6 text-center shadow-2xl"
            >
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#7aa2ff]/15 text-[#7aa2ff]">
                <Lock className="h-5 w-5" />
              </div>

              <h3 className="font-display text-lg font-bold text-white">
                Lock your Twin Code?
              </h3>
              <p className="twin-code-gradient mt-2 font-display text-3xl font-bold">
                {previewCode}
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-[#b7c0d8]">
                Once submitted, you <strong className="text-white">cannot change</strong> your Twin Code for{" "}
                <span className="text-white">{student?.email}</span>.
              </p>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowConfirm(false)}
                  disabled={submitting}
                  className="flex-1 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/[0.08]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleSubmitCode}
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#07070c] transition hover:bg-[#e5eeff] disabled:opacity-60"
                >
                  {submitting ? "Locking..." : "Confirm & Lock"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Right-side floating Chat button + slide-over drawer (fixed to viewport) */}
      {step === "matched" && entry && partner && (
        <TwinChat twinCode={entry.twinCode} partnerName={partner.fullName} />
      )}
    </main>
  );
}
