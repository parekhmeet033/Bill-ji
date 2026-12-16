import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_BASE_URL } from './config';

const DEFAULT_STATE = {
  active: false,
  message: '',
  platformName: 'BillJi POS',
  supportEmail: 'support@billji.in',
};

const MaintenanceContext = createContext(null);

export function MaintenanceProvider({ children }) {
  const [state, setState] = useState(DEFAULT_STATE);
  const [checking, setChecking] = useState(false);

  const checkStatus = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch(`${API_BASE_URL}/system-status`, {
        headers: { Accept: 'application/json' },
      });
      if (res.status === 503) {
        setState((prev) => ({ ...prev, active: true }));
        return true;
      }
      const data = await res.json().catch(() => null);
      const info = data?.data;
      if (info && typeof info.maintenance_mode === 'boolean') {
        setState((prev) => ({
          active: info.maintenance_mode,
          message: info.maintenance_mode ? prev.message : '',
          platformName: info.platform_name || prev.platformName,
          supportEmail: info.support_email || prev.supportEmail,
        }));
        return info.maintenance_mode;
      }
      setState((prev) => ({ ...prev, active: false }));
      return false;
    } catch {
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const onMaintenance = (event) => {
      const detail = event?.detail || {};
      setState((prev) => ({
        active: detail.active !== undefined ? Boolean(detail.active) : true,
        message: detail.message || prev.message,
        platformName: detail.platformName || prev.platformName,
        supportEmail: detail.supportEmail || prev.supportEmail,
      }));
    };
    window.addEventListener('billji:maintenance', onMaintenance);
    return () => window.removeEventListener('billji:maintenance', onMaintenance);
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      checking,
      checkStatus,
    }),
    [state, checking, checkStatus],
  );

  return (
    <MaintenanceContext.Provider value={value}>
      {children}
    </MaintenanceContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMaintenance() {
  const ctx = useContext(MaintenanceContext);
  if (!ctx) throw new Error('useMaintenance must be used within a MaintenanceProvider');
  return ctx;
}
