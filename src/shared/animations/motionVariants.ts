/**
 * GB Locações — Configurações e Variantes de Animação Centralizadas
 * Easing premium: [0.22, 1, 0.36, 1]
 * Prioridade: GPU-accelerated (transform, opacity) com respeito a prefers-reduced-motion
 */

import type { Variants } from 'motion/react';

export const PREMIUM_EASING: [number, number, number, number] = [0.22, 1, 0.36, 1];

// 1. Transição de Páginas (300-350ms, fade-in + 10px deslocamento)
export const pageTransitionVariants: Variants = {
  initial: { 
    opacity: 0, 
    y: 10 
  },
  animate: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.32,
      ease: PREMIUM_EASING,
      when: 'beforeChildren'
    }
  },
  exit: { 
    opacity: 0, 
    y: -6,
    transition: {
      duration: 0.16,
      ease: PREMIUM_EASING
    }
  }
};

// 2. Entrada Sequencial dos Elementos (Stagger 40-50ms)
export const staggerContainerVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.02
    }
  }
};

export const staggerItemVariants: Variants = {
  initial: { 
    opacity: 0, 
    y: 10 
  },
  animate: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.3,
      ease: PREMIUM_EASING
    }
  }
};

// 3. Abas Internas (200-280ms, fade + deslocamento vertical discreto)
export const tabContentVariants: Variants = {
  initial: { 
    opacity: 0, 
    y: 6 
  },
  animate: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.24,
      ease: PREMIUM_EASING
    }
  },
  exit: { 
    opacity: 0, 
    y: -4,
    transition: {
      duration: 0.14,
      ease: PREMIUM_EASING
    }
  }
};

// 4. Modais (Backdrop fade, scale 0.97 -> 1, y: 8px -> 0, aprox. 250ms)
export const modalBackdropVariants: Variants = {
  initial: { 
    opacity: 0 
  },
  animate: { 
    opacity: 1,
    transition: {
      duration: 0.25,
      ease: 'easeOut'
    }
  },
  exit: { 
    opacity: 0,
    transition: {
      duration: 0.2,
      ease: 'easeIn'
    }
  }
};

export const modalContentVariants: Variants = {
  initial: { 
    opacity: 0, 
    scale: 0.97, 
    y: 8 
  },
  animate: { 
    opacity: 1, 
    scale: 1, 
    y: 0,
    transition: {
      duration: 0.25,
      ease: PREMIUM_EASING
    }
  },
  exit: { 
    opacity: 0, 
    scale: 0.97, 
    y: 6,
    transition: {
      duration: 0.2,
      ease: PREMIUM_EASING
    }
  }
};

// 5. Sidebar Recorte Spring (350-450ms, sem elasticidade exagerada)
export const sidebarSpringTransition = {
  type: 'spring',
  stiffness: 350,
  damping: 32,
  mass: 0.8
} as const;

// 6. Sliding Tab Underline Spring (200-280ms)
export const tabIndicatorTransition = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.6
} as const;

// 7. Transição Animada Login -> Dashboard (Sequência coordenada com Shared Element Transition)
export const LOGIN_FORM_EXIT_DURATION = 0.22; // 220ms (faixa de 180-250ms)
export const LOGIN_LOGO_MOVE_DURATION = 0.72; // 720ms (faixa de 650-800ms)

export const loginFormExitVariants: Variants = {
  initial: { opacity: 1, y: 0, scale: 1 },
  exit: {
    opacity: 0,
    y: 10,
    scale: 0.98,
    transition: {
      duration: LOGIN_FORM_EXIT_DURATION,
      ease: PREMIUM_EASING
    }
  }
};

export const loginBackdropFadeVariants: Variants = {
  initial: { opacity: 1 },
  animate: {
    opacity: 0,
    transition: {
      duration: LOGIN_LOGO_MOVE_DURATION,
      ease: PREMIUM_EASING
    }
  }
};

export const loginSidebarEnterVariants: Variants = {
  initial: { opacity: 0, x: -18 },
  animate: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.6,
      ease: PREMIUM_EASING
    }
  }
};

export const loginHeaderEnterVariants: Variants = {
  initial: { opacity: 0, y: -10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      delay: 0.2,
      ease: PREMIUM_EASING
    }
  }
};

export const loginContentEnterVariants: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      delay: 0.32,
      ease: PREMIUM_EASING
    }
  }
};
