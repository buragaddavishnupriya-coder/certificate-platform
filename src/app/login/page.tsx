"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, User as UserIcon, BookOpen, ChevronRight, Mail, Hash, Shield, GraduationCap, Building2, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { DEPARTMENTS } from "@/lib/mock-data";

type LoginType = "STUDENT" | "TEACHER" | "ADMIN" | null;

export default function LoginPage() {
  const router = useRouter();
  const [loginType, setLoginType] = useState<LoginType>(null);
  
  // Form State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("password123");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setError("");
    
    try {
      let query = supabase.from("users").select("*");

      if (loginType === "ADMIN") {
        query = query.eq("role", "ADMIN").eq("username", username).eq("password", password);
      } else if (loginType === "TEACHER") {
        query = query.eq("role", "TEACHER").eq("email", email).eq("branch_id", department).eq("password", password);
      } else if (loginType === "STUDENT") {
        query = query.eq("role", "STUDENT").eq("roll_number", rollNumber).eq("password", password);
      }

      const { data, error: dbError } = await query.limit(1);

      if (dbError) throw dbError;

      if (data && data.length > 0) {
        localStorage.setItem("currentUser", JSON.stringify(data[0]));
        router.push("/dashboard");
      } else {
        setError("Invalid credentials. Please check your details.");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during login.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute -top-[20%] -left-[10%] h-[40rem] w-[40rem] rounded-full bg-indigo-600/10 blur-[100px]" />
      <div className="absolute -bottom-[20%] -right-[10%] h-[40rem] w-[40rem] rounded-full bg-blue-600/10 blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="w-full max-w-md relative z-10"
      >
        <div className="rounded-3xl border border-slate-200 bg-white/80 p-8 shadow-2xl backdrop-blur-xl">
          <div className="mb-8 flex flex-col items-center relative">
            {loginType && (
              <button 
                onClick={() => { setLoginType(null); setError(""); }}
                className="absolute left-0 top-1 text-slate-400 hover:text-indigo-600 transition"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 border border-indigo-100">
              <BookOpen className="h-8 w-8 text-indigo-600" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
              {!loginType ? "Welcome to CertiVault" : 
                loginType === "ADMIN" ? "Admin Login" :
                loginType === "TEACHER" ? "Faculty Login" : "Student Login"
              }
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {!loginType ? "Choose your account type" : "Sign in to access your dashboard"}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {!loginType ? (
              <motion.div 
                key="role-selection"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-4"
              >
                <button 
                  onClick={() => setLoginType("STUDENT")}
                  className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-indigo-300 hover:shadow-sm transition group"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
                      <GraduationCap className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-slate-900 font-bold">Student</h3>
                      <p className="text-xs text-slate-500">View and upload your certificates</p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-indigo-600 transition" />
                </button>

                <button 
                  onClick={() => setLoginType("TEACHER")}
                  className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-indigo-300 hover:shadow-sm transition group"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-slate-900 font-bold">Faculty</h3>
                      <p className="text-xs text-slate-500">Manage your department's students</p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-indigo-600 transition" />
                </button>

                <button 
                  onClick={() => setLoginType("ADMIN")}
                  className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-indigo-300 hover:shadow-sm transition group"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
                      <Shield className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-slate-900 font-bold">Administrator</h3>
                      <p className="text-xs text-slate-500">Global access and management</p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-indigo-600 transition" />
                </button>
              </motion.div>
            ) : (
              <motion.form 
                key="login-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handleLogin} 
                className="space-y-5"
              >
                {/* Error Message */}
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                {/* Admin Inputs */}
                {loginType === "ADMIN" && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Username</label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <UserIcon className="h-5 w-5 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="e.g. admin"
                        className="block w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* Faculty Inputs */}
                {loginType === "TEACHER" && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Department</label>
                      <select
                        required
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="block w-full rounded-xl border border-slate-200 bg-white py-3 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                      >
                        <option value="" disabled>Select Department</option>
                        {Object.entries(DEPARTMENTS).map(([id, name]) => (
                          <option key={id} value={id}>{name} ({id})</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Email Address</label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <Mail className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="e.g. alan@college.edu"
                          className="block w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Student Inputs */}
                {loginType === "STUDENT" && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Roll Number</label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Hash className="h-5 w-5 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        required
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        placeholder="e.g. 23481A5426"
                        className="block w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm uppercase"
                      />
                    </div>
                  </div>
                )}

                {/* Password Input (Shared for all) */}
                <div className="space-y-2 pt-2">
                  <label className="text-sm font-medium text-slate-700">Password</label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                      <Lock className="h-5 w-5 text-slate-400" />
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="mt-6 group relative flex w-full justify-center overflow-hidden rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-white disabled:opacity-70 disabled:cursor-wait"
                >
                  <span className="relative z-10 flex items-center">
                    {isLoggingIn ? "Authenticating..." : "Sign in"}
                    {!isLoggingIn && (
                      <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    )}
                  </span>
                  <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-500 group-hover:translate-x-full" />
                </button>

                {/* Helper text for testing */}
                <div className="mt-4 p-4 rounded-lg bg-indigo-50 border border-indigo-100 text-xs text-indigo-800">
                  <p className="font-semibold mb-1">Accounts present in Supabase:</p>
                  {loginType === "ADMIN" && <p>Username: <span className="font-bold">admin</span> | Password: <span className="font-bold">password123</span></p>}
                  {loginType === "TEACHER" && <p>Dept: <span className="font-bold">54 (AI & DS)</span> | Email: <span className="font-bold">alan@college.edu</span></p>}
                  {loginType === "STUDENT" && <p>Roll No: <span className="font-bold">23481A5426</span></p>}
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
