import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Wallet, Lock, Mail, Building, Eye, EyeOff, AlertCircle } from "lucide-react";

interface LoginProps {
  onLoginSuccess: () => void;
}

export function Login({ onLoginSuccess }: LoginProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "error" | "success" } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (isForgotPassword) {
      if (!email.trim()) {
        setMessage({ text: "El correo electrónico es obligatorio.", type: "error" });
        setLoading(false);
        return;
      }

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}`,
        });

        if (error) throw error;

        setMessage({
          text: "¡Instrucciones enviadas! Revisa tu correo electrónico para restablecer tu contraseña.",
          type: "success",
        });
      } catch (err: any) {
        console.error(err);
        setMessage({
          text: err.message || "Error al enviar el correo de recuperación.",
          type: "error",
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.trim() || !password.trim()) {
      setMessage({ text: "Email y contraseña son obligatorios.", type: "error" });
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        if (!companyName.trim()) {
          setMessage({ text: "El nombre del negocio es obligatorio.", type: "error" });
          setLoading(false);
          return;
        }

        const { error, data } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              company_name: companyName.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          onLoginSuccess();
        } else {
          setMessage({
            text: "¡Registro completo! Revisa tu bandeja de entrada para verificar tu correo e iniciar sesión.",
            type: "success",
          });
          setIsSignUp(false);
          setPassword("");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
        onLoginSuccess();
      }
    } catch (err: any) {
      console.error(err);
      setMessage({
        text: err.message || "Error al autenticar. Verifica tus credenciales.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background glowing ambient elements */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-emerald-500/10 rounded-full filter blur-[80px] animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-500/10 rounded-full filter blur-[90px] animate-pulse delay-700"></div>

      <div className="w-full max-w-md bg-slate-900/40 border border-slate-800/50 backdrop-blur-xl rounded-3xl p-8 shadow-2xl relative z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-white tracking-tight">MankerzWallet</h1>
            <p className="text-xs text-slate-400">
              {isForgotPassword
                ? "Ingresá tu correo para recuperar tu contraseña."
                : isSignUp
                ? "Crea una cuenta para tu negocio."
                : "Ingresá tus credenciales para acceder."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {isSignUp && !isForgotPassword && (
            <div className="space-y-2">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Nombre de tu Negocio / Marca
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Building className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ej. Mi Agencia Digital"
                  className="w-full bg-slate-950/80 border border-slate-850 rounded-2xl pl-10 pr-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
              Correo Electrónico
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@correo.com"
                className="w-full bg-slate-950/80 border border-slate-850 rounded-2xl pl-10 pr-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          {!isForgotPassword && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  Contraseña
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setIsSignUp(false);
                      setMessage(null);
                    }}
                    className="text-[9px] text-emerald-400 hover:text-emerald-300 font-bold underline cursor-pointer focus:outline-none"
                  >
                    ¿La olvidaste?
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950/80 border border-slate-850 rounded-2xl pl-10 pr-10 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {message && (
            <div
              className={`border rounded-2xl p-3 flex items-start gap-2.5 text-xs ${
                message.type === "error"
                  ? "bg-rose-500/10 border-rose-500/20 text-rose-400"
                  : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              }`}
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold block">
                  {message.type === "error" ? "Hubo un problema" : "Acción completada"}
                </strong>
                {message.text}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold h-12 rounded-2xl transition-all shadow-lg shadow-emerald-500/10 cursor-pointer text-sm flex items-center justify-center gap-2"
          >
            {loading ? "Cargando..." : isForgotPassword ? "Enviar Instrucciones" : isSignUp ? "Crear Cuenta" : "Acceder al Panel"}
          </button>
        </form>

        <div className="text-center space-y-4">
          {isForgotPassword ? (
            <p className="text-xs text-slate-400">
              ¿Recordaste tu contraseña?{" "}
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setMessage(null);
                }}
                className="text-emerald-400 hover:text-emerald-300 font-bold underline cursor-pointer focus:outline-none"
              >
                Inicia Sesión
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              {isSignUp ? "¿Ya tienes una cuenta?" : "¿Aún no tienes cuenta?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setMessage(null);
                }}
                className="text-emerald-400 hover:text-emerald-300 font-bold underline cursor-pointer focus:outline-none"
              >
                {isSignUp ? "Inicia Sesión" : "Regístrate ahora"}
              </button>
            </p>
          )}
          <div className="text-center">
            <span className="text-[10px] text-slate-600 font-mono">
              MankerzWallet
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
