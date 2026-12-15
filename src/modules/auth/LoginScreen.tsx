import React, { useState, useRef } from 'react';
import { 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/AppContext';
import { PREMIUM_EASING, LOGIN_FORM_EXIT_DURATION } from '@/shared/animations/motionVariants';
import logoGb from '@/assets/logogb.jpeg';

export const LoginScreen: React.FC = () => {
  const { login, completeLogin, startLoginTransition } = useApp();
  const shouldReduceMotion = useReducedMotion();

  const logoRef = useRef<HTMLDivElement>(null);
  const [isSubmittingSuccess, setIsSubmittingSuccess] = useState(false);
  const [authStatus, setAuthStatus] = useState<'idle' | 'authenticating' | 'success'>('idle');

  const [rememberLogin, setRememberLogin] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gb_remember_login') === 'true';
    } catch {
      return false;
    }
  });

  const [username, setUsername] = useState<string>(() => {
    try {
      const shouldRemember = localStorage.getItem('gb_remember_login') === 'true';
      return shouldRemember ? (localStorage.getItem('gb_saved_username') || '') : '';
    } catch {
      return '';
    }
  });

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isSubmittingSuccess || authStatus === 'success') return;

    setErrorMessage(null);
    setIsLoading(true);
    setAuthStatus('authenticating');

    try {
      // 1. Chamada à API real de autenticação no backend Go
      const result = await login(username, password);
      if (!result.success || !result.user) {
        setErrorMessage(result.message || 'Credenciais inválidas. Verifique seu usuário/e-mail e senha.');
        setIsLoading(false);
        setAuthStatus('idle');
        return;
      }

      const authenticatedUser = result.user;

      const persistPreferences = () => {
        if (rememberLogin) {
          localStorage.setItem('gb_remember_login', 'true');
          localStorage.setItem('gb_saved_username', username.trim());
        } else {
          localStorage.removeItem('gb_remember_login');
          localStorage.removeItem('gb_saved_username');
        }
      };

      // Caso o usuário prefira movimento reduzido, entra imediatamente sem animações
      if (shouldReduceMotion) {
        persistPreferences();
        completeLogin(authenticatedUser);
        return;
      }

      // 2. Credenciais autenticadas com sucesso (HTTP 200): ativa confirmação visual verde
      setIsLoading(false);
      setAuthStatus('success');

      // 3. Sequência coordenada:
      // - Mudança para verde: 250ms
      // - Desenho progressivo do check SVG: 400ms
      // - Pequena pausa de confirmação visível: 350ms
      // Total de espera = 750ms antes de disparar o desvanecimento do formulário
      setTimeout(() => {
        // 4. Inicia saída suave do formulário (180–250ms) mantendo a logo GB no centro
        setIsSubmittingSuccess(true);

        // Mede as coordenadas exatas da logo centralizada antes da rotação/transição
        const startRect = logoRef.current ? logoRef.current.getBoundingClientRect() : null;

        setTimeout(() => {
          if (startRect && startRect.width > 0 && startRect.height > 0) {
            startLoginTransition({
              top: startRect.top,
              left: startRect.left,
              width: startRect.width,
              height: startRect.height,
            });
          } else {
            const fallbackW = 88;
            const fallbackH = 88;
            const fallbackL = typeof window !== 'undefined' ? (window.innerWidth - fallbackW) / 2 : 100;
            const fallbackT = typeof window !== 'undefined' ? Math.max(80, (window.innerHeight - 380) / 2) : 100;
            startLoginTransition({
              top: fallbackT,
              left: fallbackL,
              width: fallbackW,
              height: fallbackH,
            });
          }

          persistPreferences();

          // 5. Conclui autenticação no contexto, disparando o voo da logo e a entrada do dashboard
          completeLogin(authenticatedUser);
        }, LOGIN_FORM_EXIT_DURATION * 1000);
      }, 750);
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao conectar ao servidor de autenticação.');
      setIsLoading(false);
      setAuthStatus('idle');
    }
  };

  return (
    <div className="min-h-screen w-full bg-stone-50/70 text-neutral-900 flex items-center justify-center p-4 sm:p-6 font-sans selection:bg-[#FD8704] selection:text-white relative overflow-hidden">
      {/* Detalhe de iluminação sutil e quente no fundo */}
      <div 
        className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-15%,rgba(253,135,4,0.06),transparent)] pointer-events-none" 
        aria-hidden="true"
      />

      {/* Card Centralizado de Login */}
      <main className="relative z-10 w-full max-w-[420px] bg-white rounded-2xl border border-stone-200/90 shadow-[0_12px_40px_-8px_rgba(0,0,0,0.08),0_4px_16px_-4px_rgba(0,0,0,0.03)] p-6 sm:p-8 space-y-6">
        {/* Marca Real e Identificação do Sistema */}
        <div className="flex flex-col items-center justify-center text-center">
          {/* Logo GB Locações: Preservada durante a saída do formulário para o Shared Element Transition */}
          <div 
            ref={logoRef}
            id="login-brand-logo"
            className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-neutral-950 p-2 border border-neutral-800 shadow-md shadow-neutral-950/15 flex items-center justify-center"
          >
            <img
              src={logoGb}
              alt="GB Locações"
              className="w-full h-full object-contain"
            />
          </div>

          <motion.div 
            className="mt-4 flex flex-col items-center"
            animate={isSubmittingSuccess ? { opacity: 0, y: -6 } : { opacity: 1, y: 0 }}
            transition={{ duration: LOGIN_FORM_EXIT_DURATION, ease: PREMIUM_EASING }}
          >
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
              Sistema de Gestão
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
              Acesse sua conta para continuar
            </p>
          </motion.div>
        </div>

        {/* Mensagem de Erro (Mantém na tela normalmente em caso de erro) */}
        {errorMessage && (
          <div 
            role="alert" 
            className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {/* Formulário com saída suave sincronizada ao login realizado com sucesso */}
        <motion.div
          animate={isSubmittingSuccess ? { opacity: 0, y: 8, scale: 0.98 } : { opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: LOGIN_FORM_EXIT_DURATION, ease: PREMIUM_EASING }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5 text-left">
              <label 
                htmlFor="login-username" 
                className="text-xs font-semibold text-neutral-700 block"
              >
                Usuário ou E-mail
              </label>
              <div className="relative flex items-center group">
                <User className="w-4 h-4 text-neutral-400 group-focus-within:text-[#FD8704] absolute left-3.5 pointer-events-none transition-colors" />
                <input
                  id="login-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="seu.email@empresa.com.br"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-neutral-50/60 hover:bg-neutral-50 focus:bg-white text-neutral-900 text-sm rounded-xl border border-neutral-200 focus:border-[#FD8704] focus:ring-4 focus:ring-[#FD8704]/10 outline-none transition-all placeholder:text-neutral-400"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label 
                htmlFor="login-password" 
                className="text-xs font-semibold text-neutral-700 block"
              >
                Senha
              </label>
              <div className="relative flex items-center group">
                <Lock className="w-4 h-4 text-neutral-400 group-focus-within:text-[#FD8704] absolute left-3.5 pointer-events-none transition-colors" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-neutral-50/60 hover:bg-neutral-50 focus:bg-white text-neutral-900 text-sm rounded-xl border border-neutral-200 focus:border-[#FD8704] focus:ring-4 focus:ring-[#FD8704]/10 outline-none transition-all placeholder:text-neutral-400 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                  className="absolute right-2.5 p-1 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Lembrar meu login */}
            <div className="flex items-center pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-neutral-600 hover:text-neutral-800 transition-colors">
                <input
                  type="checkbox"
                  checked={rememberLogin}
                  onChange={(e) => setRememberLogin(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-[#FD8704] accent-[#FD8704] focus:ring-0 cursor-pointer"
                />
                <span className="font-normal text-neutral-600">Lembrar meu login</span>
              </label>
            </div>

            {/* Botão "Entrar" com transição de cor suave para verde e desenho progressivo de check */}
            <motion.button
              type="submit"
              disabled={isLoading || isSubmittingSuccess || authStatus === 'success'}
              animate={{
                backgroundColor: authStatus === 'success' ? '#16A34A' : '#FD8704',
              }}
              transition={{
                duration: 0.25,
                ease: PREMIUM_EASING,
              }}
              className="w-full h-11 px-4 focus:outline-none focus:ring-4 focus:ring-[#FD8704]/25 disabled:opacity-95 text-white font-semibold text-sm rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer mt-2 overflow-hidden relative"
            >
              <AnimatePresence mode="wait" initial={false}>
                {authStatus === 'success' ? (
                  <motion.div
                    key="btn-success-check"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="flex items-center justify-center"
                  >
                    <motion.div
                      animate={{ scale: [0.85, 1.1, 1] }}
                      transition={{ duration: 0.42, times: [0, 0.7, 1], ease: PREMIUM_EASING }}
                      className="flex items-center justify-center"
                    >
                      <svg
                        className="w-5 h-5 text-white"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <motion.path
                          d="M4.5 12.5 L9.5 17.5 L19.5 6.5"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{
                            duration: 0.4,
                            ease: PREMIUM_EASING,
                          }}
                        />
                      </svg>
                    </motion.div>
                  </motion.div>
                ) : isLoading ? (
                  <motion.div
                    key="btn-spinner"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                  />
                ) : (
                  <motion.div
                    key="btn-idle-content"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="flex items-center justify-center gap-2"
                  >
                    <span>Entrar</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </form>
        </motion.div>
      </main>
    </div>
  );
};

