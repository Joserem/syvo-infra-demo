import React, { useState, useLayoutEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/AppContext';
import { PREMIUM_EASING, LOGIN_LOGO_MOVE_DURATION } from '@/shared/animations/motionVariants';
import logoGb from '@/assets/logogb.jpeg';

export const LoginDashboardTransition: React.FC = () => {
  const { 
    isLoginTransitioning, 
    loginTransitionStartRect, 
    endLoginTransition 
  } = useApp();

  const shouldReduceMotion = useReducedMotion();

  const [targetRect, setTargetRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!isLoginTransitioning) return;

    if (shouldReduceMotion) {
      endLoginTransition();
      return;
    }

    const isDesktop = window.innerWidth >= 768;
    const fallbackRect = isDesktop
      ? { left: 38, top: 40, width: 48, height: 48 }
      : { left: 16, top: 12, width: 40, height: 40 };

    const targetEl = document.getElementById(
      isDesktop ? 'brand-logo-desktop' : 'brand-logo-mobile'
    );

    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      const parentAside = targetEl.closest('#main-sidebar');
      const parentHeader = targetEl.closest('#main-header');

      let offsetX = 0;
      let offsetY = 0;

      if (parentAside) {
        // Compensar o deslocamento x: -20 da animação inicial da sidebar para ancoragem exata
        const asideRect = parentAside.getBoundingClientRect();
        offsetX = 16 - asideRect.left;
      } else if (parentHeader) {
        // Compensar o deslocamento y: -10 da animação inicial do header para ancoragem exata
        const headerRect = parentHeader.getBoundingClientRect();
        offsetY = 0 - headerRect.top;
      }

      setTargetRect({
        left: rect.left + offsetX,
        top: rect.top + offsetY,
        width: rect.width || fallbackRect.width,
        height: rect.height || fallbackRect.height,
      });
    } else {
      setTargetRect(fallbackRect);
    }
  }, [isLoginTransitioning, shouldReduceMotion, endLoginTransition]);

  if (!isLoginTransitioning || !loginTransitionStartRect) {
    return null;
  }

  // Posição final de ancoragem
  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
  const finalDest = targetRect || (
    isDesktop
      ? { left: 38, top: 40, width: 48, height: 48 }
      : { left: 16, top: 12, width: 40, height: 40 }
  );

  return (
    <div 
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* 1. Transição de fundo: Fundo quente do login dissipa suavemente para o fundo do sistema (#EFF1F4) */}
      <motion.div
        className="absolute inset-0 bg-stone-50/70"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{
          duration: LOGIN_LOGO_MOVE_DURATION,
          ease: PREMIUM_EASING,
        }}
      >
        <div 
          className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-15%,rgba(253,135,4,0.06),transparent)]" 
        />
      </motion.div>

      {/* 2. Logo em Shared Element Transition (Sem duplicações, conservando proporção e ancorando perfeitamente) */}
      <motion.div
        className="fixed rounded-2xl bg-neutral-950 flex items-center justify-center overflow-hidden border shadow-lg shadow-black/25 z-50 will-change-transform"
        initial={{
          top: loginTransitionStartRect.top,
          left: loginTransitionStartRect.left,
          width: loginTransitionStartRect.width,
          height: loginTransitionStartRect.height,
          padding: 8,
          borderColor: 'rgb(38 38 38)', // neutral-800
        }}
        animate={{
          top: finalDest.top,
          left: finalDest.left,
          width: finalDest.width,
          height: finalDest.height,
          padding: 0,
          borderColor: 'rgba(255, 255, 255, 0.05)', // border-white/5 na sidebar
        }}
        transition={{
          duration: LOGIN_LOGO_MOVE_DURATION,
          ease: PREMIUM_EASING,
        }}
        onAnimationComplete={() => {
          endLoginTransition();
        }}
      >
        <img
          src={logoGb}
          alt="GB Locações"
          className="w-full h-full object-contain pointer-events-none select-none"
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            aspectRatio: '1 / 1',
          }}
        />
      </motion.div>
    </div>
  );
};

export default LoginDashboardTransition;
