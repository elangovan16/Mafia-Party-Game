/* ================================================================
   context/UIContext.tsx – Theme, Toast Notifications & Modals
   ================================================================ */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ToastType = 'default' | 'success' | 'error' | 'warning';

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

export interface ModalButton {
  text: string;
  className?: string;
  action?: () => void;
}

export interface ModalConfig {
  header?: React.ReactNode;
  body?: React.ReactNode;
  buttons?: ModalButton[];
}

interface UIContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  toasts: ToastItem[];
  showToast: (msg: string, type?: ToastType) => void;
  modal: ModalConfig | null;
  showModal: (config: ModalConfig) => void;
  closeModal: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

let toastSeq = 0;

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modal, setModal] = useState<ModalConfig | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const meta = document.getElementById('meta-theme-color');
    if (theme === 'light') {
      root.classList.add('light-theme');
      meta?.setAttribute('content', '#e9dfef');
    } else {
      root.classList.remove('light-theme');
      meta?.setAttribute('content', '#1a0a2e');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'default') => {
    const id = ++toastSeq;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const showModal = useCallback((config: ModalConfig) => {
    setModal(config);
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
  }, []);

  return (
    <UIContext.Provider
      value={{
        theme,
        toggleTheme,
        toasts,
        showToast,
        modal,
        showModal,
        closeModal,
      }}
    >
      {children}
    </UIContext.Provider>
  );
};

export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside UIProvider');
  return ctx;
}
