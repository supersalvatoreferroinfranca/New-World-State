import React, { useState, useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  Coins,
  QrCode,
  ScanLine,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  KeyRound,
  Users,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Sparkles,
  History,
  Globe,
  Info,
  Lock,
  X,
  Camera,
  CheckCircle2,
  SlidersHorizontal,
  LogOut,
  Store,
  Mail,
  ArrowRight
} from 'lucide-react';
import {
  BARTER_CATEGORIES,
  BarterCategory,
  MondialConfig,
  MondialListing,
  MondialTransaction,
  MondialWallet as WalletState,
  PublicLedgerEntry
} from '../../types/mondial';
import { safeFetch } from '../../services/api';
import {
  clearCitizenSessionToken,
  clearUnifiedCitizenSession,
  getCitizenSessionToken,
  readStoredCitizen,
  setUnifiedCitizenSession,
  subscribeCitizenSession
} from '../../services/citizenSession';
import ReferralProgramPanel from './ReferralProgramPanel';
import BachecaBarattoPanel from './BachecaBarattoPanel';

interface MondialWalletProps {
  onGoToRegister?: () => void;
  onGoToDemocracy?: () => void;
}

interface CitizenSession {
  id: number;
  citizenCode?: string;
  username?: string;
  firstName?: string;
  surname?: string;
  email?: string;
  status?: string;
}

function createTransferIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `idemp-tx-${crypto.randomUUID()}`;
  }
  return `idemp-tx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function MondialWallet({ onGoToRegister }: MondialWalletProps) {
  // Unified citizen profile & in-memory signed Bearer token (shared with Direct Democracy portal)
  const [citizen, setCitizen] = useState<CitizenSession | null>(() => readStoredCitizen());
  const [sessionToken, setSessionToken] = useState<string | null>(() => getCitizenSessionToken());

  // Active view tab
  const [activeTab, setActiveTab] = useState<'overview' | 'listings' | 'pay' | 'receive' | 'ledger' | 'referrals'>('overview');

  // Wallet & transaction state
  const [mondialConfig, setMondialConfig] = useState<MondialConfig>({
    initial_balance: 10000,
    referral_bonus_amount: 5000,
    referral_target_count: 50
  });
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [transactions, setTransactions] = useState<MondialTransaction[]>([]);
  const [publicLedger, setPublicLedger] = useState<PublicLedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bannerFeedback, setBannerFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quick Login / Switch profile modal (2-step unified preflight + OTP/password)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginStep, setLoginStep] = useState<'identifier' | 'secret'>('identifier');
  const [loginCodeOrUser, setLoginCodeOrUser] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginPreflightMsg, setLoginPreflightMsg] = useState<string | null>(null);
  const [loginMaskedTarget, setLoginMaskedTarget] = useState<string | null>(null);
  const [loginTempPhoneCode, setLoginTempPhoneCode] = useState<string | null>(null);
  const [isRequestingLoginOtp, setIsRequestingLoginOtp] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  // Session unlock inline state (when profile is cached, but memory token is absent after reload)
  const [unlockPassword, setUnlockPassword] = useState<string>('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockOtpMessage, setUnlockOtpMessage] = useState<string | null>(null);
  const [unlockTempPhoneCode, setUnlockTempPhoneCode] = useState<string | null>(null);
  const [isSendingUnlockOtp, setIsSendingUnlockOtp] = useState<boolean>(false);
  const [isUnlocking, setIsUnlocking] = useState<boolean>(false);

  // Pay / Transfer State (Barter flow)
  const [recipientCode, setRecipientCode] = useState<string>('');
  const [recipientLookup, setRecipientLookup] = useState<{ found: boolean; name?: string; citizenCode?: string } | null>(null);
  const [isLookingUpRecipient, setIsLookingUpRecipient] = useState<boolean>(false);
  const [transferAmount, setTransferAmount] = useState<string>('');
  const [transferCategory, setTransferCategory] = useState<BarterCategory>('Cibo & Agricoltura');
  const [transferDescription, setTransferDescription] = useState<string>('');
  const [transferPin, setTransferPin] = useState<string>('');
  const [transferError, setTransferError] = useState<string | null>(null);
  const [isTransferring, setIsTransferring] = useState<boolean>(false);
  const [transferSuccessTx, setTransferSuccessTx] = useState<MondialTransaction | null>(null);
  const transferIdempRef = useRef<string>(createTransferIdempotencyKey());

  // QR Scanner Modal
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [scannerCameraError, setScannerCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Receive QR State
  const [receiveQrUrl, setReceiveQrUrl] = useState<string>('');
  const [receiveAmount, setReceiveAmount] = useState<string>('');
  const [receiveDescription, setReceiveDescription] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // PIN Setup Modal
  const [isPinModalOpen, setIsPinModalOpen] = useState<boolean>(false);
  const [currentPinInput, setCurrentPinInput] = useState<string>('');
  const [newPin, setNewPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isSavingPin, setIsSavingPin] = useState<boolean>(false);
  const [pinResetMode, setPinResetMode] = useState<boolean>(false);
  const [resetAuthSecret, setResetAuthSecret] = useState<string>('');
  const [pinResetOtpMsg, setPinResetOtpMsg] = useState<string | null>(null);
  const [pinResetTempPhoneCode, setPinResetTempPhoneCode] = useState<string | null>(null);
  const [isSendingPinResetOtp, setIsSendingPinResetOtp] = useState<boolean>(false);

  // Filter for personal transactions
  const [txFilter, setTxFilter] = useState<'all' | 'received' | 'sent'>('all');
  const [walletAccessDenied, setWalletAccessDenied] = useState<boolean>(false);

  const showNotice = useCallback((notice: { type: 'success' | 'error'; text: string }) => {
    setBannerFeedback(notice);
    setTimeout(() => {
      setBannerFeedback((prev) => (prev?.text === notice.text ? null : prev));
    }, 6000);
  }, []);

  // Sync unified citizen profile & in-memory token across views and tabs
  useEffect(() => {
    const unsubscribe = subscribeCitizenSession(({ citizen: nextCit, token: nextToken }) => {
      setCitizen(nextCit);
      setSessionToken(nextToken);
      if (!nextToken) {
        setWallet(null);
        setTransactions([]);
      }
      setWalletAccessDenied(false);
    });
    return unsubscribe;
  }, []);

  const isCitizenAuthorized = Boolean(
    citizen &&
      citizen.id &&
      !walletAccessDenied &&
      (!citizen.status || citizen.status === 'approved')
  );

  const handleSessionExpired = useCallback(() => {
    clearCitizenSessionToken();
    setWallet(null);
    setTransactions([]);
    setUnlockError('Sessione di sicurezza scaduta o da confermare. Richiedi un codice via email o inserisci la password per continuare.');
  }, []);

  // Load wallet data (ONLY when authenticated with a valid signed Bearer token)
  const loadWalletData = useCallback(
    async (silent = false) => {
      if (!citizen || !citizen.id || (citizen.status && citizen.status !== 'approved')) {
        setWallet(null);
        setTransactions([]);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (!sessionToken) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (!silent) setIsLoading(true);
      else setIsRefreshing(true);
      setErrorMsg(null);

      try {
        const res = await safeFetch('/api/mondial/wallet', {
          headers: {
            Authorization: `Bearer ${sessionToken}`
          }
        });
        const data = await res.json();
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        if (res.status === 403) {
          setWalletAccessDenied(true);
          setWallet(null);
          setTransactions([]);
          return;
        }
        if (res.ok && data.success) {
          setWalletAccessDenied(false);
          setWallet(data.wallet);
          setTransactions(data.transactions || []);
        } else {
          setErrorMsg(data.message || 'Errore nel caricamento del saldo Mondial.');
        }
      } catch (err: any) {
        setErrorMsg('Impossibile connettersi al circuito Mondial: ' + (err?.message || 'Errore di rete'));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [citizen, sessionToken, handleSessionExpired]
  );

  // Load public ledger
  const loadPublicLedger = useCallback(async () => {
    try {
      const res = await safeFetch('/api/mondial/public-ledger?limit=60');
      const data = await res.json();
      if (data.success) {
        setPublicLedger(data.ledger || []);
      }
    } catch (err) {
      console.warn('Errore caricamento registro pubblico:', err);
    }
  }, []);

  const loadMondialConfig = useCallback(async () => {
    try {
      const res = await safeFetch('/api/mondial/config');
      const data = await res.json();
      if (data?.success && data?.config) {
        setMondialConfig({
          initial_balance: Number(data.config.initial_balance) || 10000,
          referral_bonus_amount: Number(data.config.referral_bonus_amount) || 5000,
          referral_target_count: Number(data.config.referral_target_count) || 50,
          updated_at: data.config.updated_at || null
        });
      }
    } catch {
      // Fallback to default 10.000 Ɱ
    }
  }, []);

  useEffect(() => {
    loadMondialConfig();
    loadWalletData();
    loadPublicLedger();
  }, [loadMondialConfig, loadWalletData, loadPublicLedger]);

  // Generate QR Code for receiving value
  useEffect(() => {
    if (!isCitizenAuthorized || !sessionToken) return;
    const activeCode = wallet?.citizen_code || citizen?.citizenCode || '';
    if (!activeCode) return;
    const payload = JSON.stringify({
      nws_mondial: true,
      code: activeCode,
      name: wallet?.citizen_name || 'Cittadino Sovrano',
      amount: receiveAmount ? parseFloat(receiveAmount) : undefined,
      description: receiveDescription.trim() || undefined
    });

    QRCode.toDataURL(payload, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0a1c3e',
        light: '#ffffff'
      }
    })
      .then((url) => {
        setReceiveQrUrl(url);
      })
      .catch((err) => {
        console.error('QR generation error:', err);
      });
  }, [isCitizenAuthorized, sessionToken, wallet?.citizen_code, wallet?.citizen_name, citizen?.citizenCode, receiveAmount, receiveDescription]);

  // Recipient lookup debounced (strictly verified against approved citizens)
  useEffect(() => {
    if (!recipientCode || recipientCode.trim().length < 3) {
      setRecipientLookup(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLookingUpRecipient(true);
      try {
        const res = await safeFetch(`/api/mondial/lookup-citizen?code=${encodeURIComponent(recipientCode.trim())}`);
        const data = await res.json();
        if (data.success && data.found) {
          setRecipientLookup({ found: true, name: data.fullName, citizenCode: data.citizenCode });
        } else {
          setRecipientLookup({ found: false });
        }
      } catch {
        setRecipientLookup({ found: false });
      } finally {
        setIsLookingUpRecipient(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [recipientCode]);

  // Camera QR Code Scanner lifecycle
  const stopCamera = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  const scanQrFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert'
      });

      if (code && code.data) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([40, 30, 60]);
        }

        try {
          const parsed = JSON.parse(code.data);
          if (parsed && (parsed.nws_mondial || parsed.code)) {
            setRecipientCode(String(parsed.code || '').toUpperCase());
            if (parsed.amount) setTransferAmount(String(parsed.amount));
            if (parsed.description) setTransferDescription(parsed.description);
          } else {
            setRecipientCode(code.data.trim().toUpperCase());
          }
        } catch {
          setRecipientCode(code.data.trim().toUpperCase());
        }

        transferIdempRef.current = createTransferIdempotencyKey();
        setIsScannerOpen(false);
        setActiveTab('pay');
        stopCamera();
        return;
      }
    }

    animationFrameRef.current = requestAnimationFrame(scanQrFrame);
  }, [stopCamera]);

  const startCamera = useCallback(async () => {
    setScannerCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        scanQrFrame();
      }
    } catch (err) {
      console.error('Camera access error:', err);
      setScannerCameraError('Impossibile accedere alla fotocamera. Concedi i permessi nel browser o inserisci il codice cittadino manualmente.');
    }
  }, [scanQrFrame]);

  useEffect(() => {
    if (isScannerOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isScannerOpen, startCamera, stopCamera]);

  // Execute P2P Transfer
  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    if (!wallet || !sessionToken) {
      handleSessionExpired();
      return;
    }

    if (!wallet.has_pin) {
      setTransferError('Devi prima impostare il PIN dispositivo a 4–6 cifre prima di effettuare pagamenti.');
      return;
    }

    const amt = parseFloat(transferAmount);
    if (isNaN(amt) || amt <= 0) {
      setTransferError('Inserisci un importo valido superiore a 0 Ɱ.');
      return;
    }
    if (amt > wallet.balance) {
      setTransferError(`Saldo insufficiente: disponi di ${wallet.balance.toFixed(2)} Ɱ.`);
      return;
    }
    if (!recipientCode.trim()) {
      setTransferError('Inserisci il codice del cittadino destinatario.');
      return;
    }
    if (recipientLookup && !recipientLookup.found) {
      setTransferError('Destinatario non trovato o non approvato nell\'Anagrafe Sovrana.');
      return;
    }
    if (!transferDescription.trim() || transferDescription.trim().length < 3) {
      setTransferError('La causale del baratto (descrizione del bene o servizio) è obbligatoria.');
      return;
    }
    if (!/^\d{4,6}$/.test(transferPin.trim())) {
      setTransferError('Inserisci il tuo PIN numerico (4–6 cifre) per autorizzare il pagamento.');
      return;
    }

    setIsTransferring(true);
    try {
      const res = await safeFetch('/api/mondial/transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          receiverCode: recipientCode.trim().toUpperCase(),
          amount: amt,
          category: transferCategory,
          description: transferDescription.trim(),
          pin: transferPin.trim(),
          idempotencyKey: transferIdempRef.current
        })
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setTransferSuccessTx(data.transaction);
        setTransferAmount('');
        setTransferDescription('');
        setTransferPin('');
        setRecipientCode('');
        setRecipientLookup(null);
        transferIdempRef.current = createTransferIdempotencyKey();
        await loadWalletData(true);
        loadPublicLedger();
      } else {
        setTransferError(data.message || 'Errore durante il trasferimento.');
      }
    } catch (err: any) {
      setTransferError('Errore di connessione: ' + (err?.message || 'Impossibile completare il trasferimento'));
    } finally {
      setIsTransferring(false);
    }
  };

  // Request Email OTP to reset or initialize PIN when old PIN is unknown/absent
  const handleRequestPinResetOtp = async () => {
    setPinError(null);
    setPinResetOtpMsg(null);
    setPinResetTempPhoneCode(null);

    if (!sessionToken) {
      handleSessionExpired();
      return;
    }

    setIsSendingPinResetOtp(true);
    try {
      const res = await safeFetch('/api/mondial/request-pin-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({})
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }

      const data = await res.json().catch(() => ({}));
      const shouldFallbackToPreflight =
        res.status === 404 || data?.message === 'Fallback OK';

      if (shouldFallbackToPreflight) {
        const identifier = citizen?.citizenCode || citizen?.username || citizen?.email || '';
        if (!identifier) {
          setPinError('Identificativo cittadino non disponibile per l\'invio del codice email.');
          return;
        }
        const preRes = await safeFetch('/api/democracy/preflight', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            usernameOrCode: identifier,
            forceEmailOtp: true
          })
        });
        const preData = await preRes.json().catch(() => ({}));
        if (preRes.ok && preData.success) {
          if (preData.mode === 'temp-phone' && preData.tempPassword) {
            setPinResetTempPhoneCode(preData.tempPassword);
            setPinResetOtpMsg('Codice temporaneo generato per il tuo profilo.');
          } else {
            const dest = preData.maskedTarget || citizen?.email || 'tua email registrata';
            setPinResetOtpMsg(`Codice di verifica inviato a ${dest}. Controlla la casella email e inseriscilo qui sotto.`);
          }
          return;
        }
        setPinError(preData.message || 'Impossibile inviare il codice di verifica via email.');
        return;
      }

      if (res.ok && data.success) {
        if (data.channel === 'phone' && data.tempPassword) {
          setPinResetTempPhoneCode(data.tempPassword);
          setPinResetOtpMsg('Codice temporaneo generato per il tuo profilo.');
        } else {
          const dest = data.maskedTarget || citizen?.email || 'tua email registrata';
          setPinResetOtpMsg(`Codice di verifica inviato a ${dest}. Controlla la casella email e inseriscilo qui sotto.`);
        }
      } else {
        setPinError(data.message || 'Impossibile inviare il codice di verifica.');
      }
    } catch (err: any) {
      setPinError('Errore di connessione: ' + (err?.message || 'Impossibile inviare il codice'));
    } finally {
      setIsSendingPinResetOtp(false);
    }
  };

  // Save Security PIN (creates new, verifies currentPin, or verifies resetSecret via email OTP/password)
  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (!sessionToken) {
      handleSessionExpired();
      return;
    }
    if (wallet?.has_pin && !pinResetMode && !/^\d{4,6}$/.test(currentPinInput.trim())) {
      setPinError('Inserisci il PIN attuale (4–6 cifre) oppure scegli la verifica via Email / Password.');
      return;
    }
    if (wallet?.has_pin && pinResetMode && !resetAuthSecret.trim()) {
      setPinError('Inserisci il codice temporaneo ricevuto via email oppure la tua Password Cittadinanza.');
      return;
    }
    if (!/^\d{4,6}$/.test(newPin.trim())) {
      setPinError('Il nuovo PIN deve essere composto esclusivamente da 4 a 6 cifre numeriche.');
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setPinError('I nuovi PIN inseriti non corrispondono.');
      return;
    }

    setIsSavingPin(true);
    try {
      const payload: Record<string, string> = {
        pin: newPin.trim()
      };
      if (wallet?.has_pin) {
        if (pinResetMode) {
          payload.resetSecret = resetAuthSecret.trim();
        } else {
          payload.currentPin = currentPinInput.trim();
        }
      }

      const res = await safeFetch('/api/mondial/set-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify(payload)
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setIsPinModalOpen(false);
        setCurrentPinInput('');
        setNewPin('');
        setConfirmPin('');
        setPinResetMode(false);
        setResetAuthSecret('');
        setPinResetOtpMsg(null);
        setPinResetTempPhoneCode(null);
        await loadWalletData(true);
        showNotice({ type: 'success', text: 'PIN di sicurezza salvato e attivato sul tuo portafoglio.' });
      } else {
        setPinError(data.message || 'Errore nel salvataggio del PIN.');
      }
    } catch (err: any) {
      setPinError('Errore di connessione: ' + (err?.message || 'Operazione fallita'));
    } finally {
      setIsSavingPin(false);
    }
  };

  const openLoginModal = () => {
    setLoginStep('identifier');
    setLoginError(null);
    setLoginPreflightMsg(null);
    setLoginMaskedTarget(null);
    setLoginTempPhoneCode(null);
    setLoginPassword('');
    setIsLoginModalOpen(true);
  };

  // Step 1 of Unified Citizen Login Modal (Preflight -> sends email OTP when applicable)
  const handleCitizenPreflight = async (e?: React.FormEvent, forceEmailOtp = false) => {
    if (e) e.preventDefault();
    setLoginError(null);
    setLoginPreflightMsg(null);
    setLoginTempPhoneCode(null);

    if (!loginCodeOrUser.trim()) {
      setLoginError('Inserisci il tuo Codice Cittadino, Username o Email.');
      return;
    }

    setIsRequestingLoginOtp(true);
    try {
      const res = await safeFetch('/api/democracy/preflight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usernameOrCode: loginCodeOrUser.trim(),
          forceEmailOtp
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLoginStep('secret');
        setLoginPreflightMsg(data.message || 'Verifica la tua email per il codice temporaneo di accesso.');
        setLoginMaskedTarget(data.maskedTarget || data.email || null);
        if (data.mode === 'temp-phone' && data.tempPassword) {
          setLoginTempPhoneCode(data.tempPassword);
        }
        setLoginPassword('');
      } else {
        setLoginError(data.message || 'Profilo non riconosciuto o non ancora approvato.');
      }
    } catch (err: any) {
      setLoginError('Errore di connessione: ' + (err?.message || 'Server non raggiungibile'));
    } finally {
      setIsRequestingLoginOtp(false);
    }
  };

  // Step 2 of Unified Citizen Login Modal
  const handleCitizenLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!loginCodeOrUser.trim() || !loginPassword.trim()) {
      setLoginError('Inserisci il codice temporaneo ricevuto o la tua password.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await safeFetch('/api/democracy/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usernameOrCode: loginCodeOrUser.trim(),
          password: loginPassword.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.citizen) {
        if (!data.token) {
          setLoginError('Accesso riconosciuto, ma il server remoto non ha ancora emesso il token di sessione firmato. Pubblica l\'aggiornamento del worker su Cloudflare per completare lo sblocco.');
          return;
        }
        setUnifiedCitizenSession(data.citizen, data.token);
        setWalletAccessDenied(false);
        setUnlockError(null);
        setUnlockOtpMessage(null);
        setIsLoginModalOpen(false);
        setLoginCodeOrUser('');
        setLoginPassword('');
        setLoginStep('identifier');
      } else {
        setLoginError(data.message || 'Codice non valido o profilo non ancora approvato.');
      }
    } catch (err: any) {
      setLoginError('Errore durante il login: ' + (err?.message || 'Server non raggiungibile'));
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Send temporary email OTP directly from the inline Wallet Unlock card
  const handleSendUnlockEmailOtp = async () => {
    if (!citizen) return;
    const identifier = citizen.citizenCode || citizen.username || citizen.email || '';
    if (!identifier) return;

    setUnlockError(null);
    setUnlockOtpMessage(null);
    setUnlockTempPhoneCode(null);
    setIsSendingUnlockOtp(true);

    try {
      const res = await safeFetch('/api/democracy/preflight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usernameOrCode: identifier,
          forceEmailOtp: true
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUnlockPassword('');
        if (data.mode === 'temp-phone' && data.tempPassword) {
          setUnlockTempPhoneCode(data.tempPassword);
          setUnlockOtpMessage('Codice temporaneo generato per il tuo profilo.');
        } else {
          const dest = data.maskedTarget || citizen.email || 'tua email registrata';
          setUnlockOtpMessage(`Codice temporaneo inviato a ${dest}. Controlla la casella email e inseriscilo qui sotto.`);
        }
      } else {
        setUnlockError(data.message || 'Impossibile inviare il codice temporaneo via email.');
      }
    } catch (err: any) {
      setUnlockError('Errore durante l\'invio del codice: ' + (err?.message || 'Riprova tra poco'));
    } finally {
      setIsSendingUnlockOtp(false);
    }
  };

  // Inline session unlock (when profile exists in storage, but memory token is absent after refresh)
  const handleUnlockSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    if (!citizen) return;
    const identifier = citizen.citizenCode || citizen.username || citizen.email || '';
    if (!identifier || !unlockPassword.trim()) {
      setUnlockError('Inserisci il codice temporaneo ricevuto via email oppure la tua password.');
      return;
    }

    setIsUnlocking(true);
    try {
      const res = await safeFetch('/api/democracy/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usernameOrCode: identifier,
          password: unlockPassword.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.citizen) {
        if (!data.token) {
          setUnlockError('Accesso riconosciuto, ma il server remoto non ha ancora emesso il token di sessione firmato. Pubblica l\'aggiornamento del worker su Cloudflare per sbloccare il portafoglio.');
          return;
        }
        setUnifiedCitizenSession(data.citizen, data.token);
        setWalletAccessDenied(false);
        setUnlockPassword('');
        setUnlockError(null);
        setUnlockOtpMessage(null);
        setUnlockTempPhoneCode(null);
      } else {
        setUnlockError(data.message || 'Codice o password non validi. Richiedi un nuovo codice via email qui sopra.');
      }
    } catch (err: any) {
      setUnlockError('Errore di connessione: ' + (err?.message || 'Riprova tra poco'));
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleCitizenLogout = () => {
    clearUnifiedCitizenSession();
    setWallet(null);
    setTransactions([]);
    setWalletAccessDenied(false);
    setUnlockPassword('');
    setUnlockError(null);
    setUnlockOtpMessage(null);
    setUnlockTempPhoneCode(null);
  };

  // Filtered transactions
  const filteredTransactions = transactions.filter((t) => {
    if (txFilter === 'received') return t.receiver_code === wallet?.citizen_code;
    if (txFilter === 'sent') return t.sender_code === wallet?.citizen_code;
    return true;
  });

  // Calculate referral progress
  const referralTarget = mondialConfig.referral_target_count || 50;
  const referralBonusFormatted = mondialConfig.referral_bonus_amount.toLocaleString('it-IT');
  const currentReferrals = wallet?.referral_count || 0;
  const referralPercent = Math.min(100, Math.round((currentReferrals / referralTarget) * 100));

  const openPinModal = () => {
    setPinError(null);
    setCurrentPinInput('');
    setNewPin('');
    setConfirmPin('');
    setPinResetMode(false);
    setResetAuthSecret('');
    setPinResetOtpMsg(null);
    setPinResetTempPhoneCode(null);
    setIsPinModalOpen(true);
  };

  const loginModalNode = isLoginModalOpen ? (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#0a1c3e] text-[#c5a880] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">Accesso Unico Cittadino</h3>
          <p className="text-xs text-slate-500">
            Accedi una sola volta per sbloccare sia Democrazia Diretta che il Portafoglio Mondial.
          </p>
        </div>

        {loginError && (
          <div className="p-2.5 bg-rose-50 text-rose-800 text-xs rounded-xl border border-rose-200 text-left">
            {loginError}
          </div>
        )}

        {loginStep === 'identifier' ? (
          <form onSubmit={(e) => handleCitizenPreflight(e, false)} className="space-y-3 text-left">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Codice Cittadino / Username / Email
              </label>
              <input
                type="text"
                required
                placeholder="es. FN5B-XTTT-HKUK-OMMD"
                value={loginCodeOrUser}
                onChange={(e) => setLoginCodeOrUser(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
              />
              <p className="text-[11px] text-slate-500 mt-1.5">
                Al passaggio successivo potrai ricevere il codice temporaneo via email oppure usare la tua password.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={isRequestingLoginOtp}
                className="flex-1 py-2.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isRequestingLoginOtp ? 'Verifica...' : (
                  <>
                    Continua <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCitizenLogin} className="space-y-3 text-left">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <div className="truncate pr-2">
                <div className="text-[10px] font-bold uppercase text-slate-400">Profilo</div>
                <div className="font-mono font-bold text-slate-800 truncate">{loginCodeOrUser}</div>
                {loginMaskedTarget && (
                  <div className="text-[10px] text-emerald-700">Email: {loginMaskedTarget}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setLoginStep('identifier');
                  setLoginError(null);
                  setLoginPreflightMsg(null);
                }}
                className="text-[11px] font-bold text-[#0a1c3e] hover:underline shrink-0 cursor-pointer"
              >
                Cambia
              </button>
            </div>

            {loginPreflightMsg && (
              <div className="p-2.5 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 text-left">
                {loginPreflightMsg}
              </div>
            )}

            {loginTempPhoneCode && (
              <div className="p-2.5 bg-slate-900 text-emerald-300 font-mono text-xs rounded-xl text-center">
                Codice rilevato: <strong>{loginTempPhoneCode}</strong>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Codice Email (NWS-...) o Password
              </label>
              <input
                type="text"
                autoComplete="one-time-code"
                required
                autoFocus
                placeholder="es. NWS-123456"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
              />
            </div>

            <button
              type="button"
              onClick={() => handleCitizenPreflight(undefined, true)}
              disabled={isRequestingLoginOtp}
              className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-3.5 h-3.5" />
              {isRequestingLoginOtp ? 'Invio in corso...' : 'Invia / Reinvia codice via Email'}
            </button>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={isLoggingIn}
                className="flex-1 py-2.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isLoggingIn ? 'Accesso...' : 'Accedi'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  ) : null;

  if (!isCitizenAuthorized) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] text-slate-800 pb-24 pt-6 md:pt-10 font-sans">
        <div className="max-w-5xl mx-auto px-4 space-y-6">
          {bannerFeedback && (
            <div
              className={`rounded-2xl p-4 border flex items-center justify-between gap-3 text-xs font-medium ${
                bannerFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <span>{bannerFeedback.text}</span>
              <button
                type="button"
                onClick={() => setBannerFeedback(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Chiudi avviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Header Pubblico Esecutivo */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1">
                <Coins className="w-3.5 h-3.5" />
                Circuito Sovrano Mondial (Ɱ) • Accesso Esecutivo
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0a1c3e]">
                Portafoglio Digitale, Baratto Solidale & Registro Pubblico
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dotazione iniziale di <strong className="tabular-nums">{mondialConfig.initial_balance.toLocaleString('it-IT')} Ɱ</strong> riservata ai cittadini approvati dall&apos;Anagrafe Centrale, oltre a <strong className="tabular-nums">{mondialConfig.referral_bonus_amount.toLocaleString('it-IT')} Ɱ</strong> al raggiungimento di <strong className="tabular-nums">{mondialConfig.referral_target_count}</strong> inviti convalidati.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={openLoginModal}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4 text-[#c5a880]" />
                <span>Accedi / Sblocca Portafoglio</span>
              </button>
              {onGoToRegister && !citizen && (
                <button
                  type="button"
                  onClick={onGoToRegister}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-[#0a1c3e] border border-slate-300 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Richiedi Cittadinanza</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Avviso Stato Pratica Anagrafica per profili non ancora approvati */}
          {citizen && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 text-xs text-amber-950">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">
                    Profilo rilevato: {`${citizen.firstName || ''} ${citizen.surname || ''}`.trim() || citizen.username || citizen.citizenCode}
                  </div>
                  <p className="text-amber-800 mt-0.5">
                    {citizen.status === 'rejected'
                      ? 'La pratica anagrafica risulta sospesa o respinta: l’attivazione del portafoglio Mondial richiede la convalida dell’Anagrafe Centrale.'
                      : 'La richiesta di cittadinanza è attualmente in attesa di convalida anagrafica. Il portafoglio Mondial verrà attivato al momento dell’approvazione.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCitizenLogout}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-semibold text-xs flex items-center gap-1.5 self-start sm:self-center cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Cambia Profilo</span>
              </button>
            </div>
          )}

          {/* Bacheca Baratto Reale (Sola Lettura Pubblica; azioni richiedono sblocco cittadino) */}
          <BachecaBarattoPanel
            wallet={null}
            sessionToken={null}
            onOpenPinSetup={openLoginModal}
            onPurchaseSuccess={async () => {
              await loadPublicLedger();
            }}
            onReplyToRequest={() => openLoginModal()}
            onSessionExpired={handleSessionExpired}
            onNotify={showNotice}
          />

          {/* Registro Pubblico Reale delle Transazioni */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Globe className="w-5 h-5 text-[#0a1c3e]" />
                <div>
                  <h2 className="text-base font-serif font-bold text-[#0a1c3e]">
                    Registro Pubblico delle Transazioni Mondial
                  </h2>
                  <p className="text-xs text-slate-500">
                    Scambi reali di baratto solidale registrati sul database istituzionale (nessun dato simulato)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={loadPublicLedger}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Aggiorna Registro</span>
              </button>
            </div>

            {publicLedger.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                Nessuna transazione pubblica reale ancora registrata nel libro mastro Mondial.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4 font-bold">Data</th>
                      <th className="py-3 px-4 font-bold">Tipo</th>
                      <th className="py-3 px-4 font-bold">Mittente → Destinatario</th>
                      <th className="py-3 px-4 font-bold">Categoria & Causale</th>
                      <th className="py-3 px-4 font-bold text-right">Importo (Ɱ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {publicLedger.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {new Date(entry.created_at).toLocaleString('it-IT', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-700">
                          {entry.tx_type}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                          {entry.sender_ref} → {entry.recipient_ref}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <span className="font-semibold text-slate-800">{entry.category}</span>
                          {entry.description ? ` • ${entry.description}` : ''}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#0a1c3e] whitespace-nowrap">
                          {Number(entry.amount).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Ɱ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        {loginModalNode}
      </div>
    );
  }

  // Approved citizen recognized in browser storage, but signed session token not yet minted in memory
  if (!sessionToken) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] text-slate-800 pb-24 pt-6 md:pt-12 font-sans">
        <div className="max-w-md mx-auto px-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0a1c3e] text-[#c5a880] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0a1c3e]">Sblocca Sessione Portafoglio</h2>
                <p className="text-xs text-slate-500">
                  Ricevi un codice temporaneo via email oppure inserisci la tua password per sbloccare l&apos;accesso unico.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Profilo Rilevato</div>
              <div className="font-bold text-slate-900">
                {`${citizen?.firstName || ''} ${citizen?.surname || ''}`.trim() || citizen?.username || 'Cittadino Sovrano'}
              </div>
              <div className="font-mono text-slate-600">
                {citizen?.citizenCode || citizen?.username || citizen?.email}
              </div>
              {citizen?.email && (
                <div className="text-[11px] text-slate-500 truncate">{citizen.email}</div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSendUnlockEmailOtp}
              disabled={isSendingUnlockOtp}
              className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              {isSendingUnlockOtp ? 'Invio codice via Email...' : 'Invia codice temporaneo via Email'}
            </button>

            {unlockOtpMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{unlockOtpMessage}</span>
              </div>
            )}

            {unlockTempPhoneCode && (
              <div className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs text-center">
                Codice rilevato: <strong>{unlockTempPhoneCode}</strong>
              </div>
            )}

            {unlockError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{unlockError}</span>
              </div>
            )}

            <form onSubmit={handleUnlockSession} className="space-y-3.5" autoComplete="off">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Codice Email (NWS-...) o Password *
                </label>
                <input
                  type="text"
                  name="nws-wallet-otp"
                  autoComplete="one-time-code"
                  required
                  value={unlockPassword}
                  onChange={(e) => setUnlockPassword(e.target.value)}
                  placeholder="es. NWS-123456 oppure password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                />
              </div>

              <button
                type="submit"
                disabled={isUnlocking}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {isUnlocking ? 'Verifica in corso...' : 'Sblocca Portafoglio Mondial'}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={openLoginModal}
                className="font-semibold text-[#0a1c3e] hover:underline cursor-pointer"
              >
                Accedi con altro profilo
              </button>
              <button
                type="button"
                onClick={handleCitizenLogout}
                className="font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Esci
              </button>
            </div>
          </div>
        </div>
        {loginModalNode}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-800 pb-24 pt-4 md:pt-8 font-sans selection:bg-[#c5a880]/30 selection:text-[#0a1c3e]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* TOP BAR / CITIZEN BADGE */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0a1c3e] flex items-center justify-center text-[#c5a880] border border-[#c5a880]/30">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#0a1c3e] tracking-tight">
                  Mondial <span className="text-[#c5a880]">(Ɱ)</span>
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 rounded-md border border-emerald-200">
                  Baratto Solidale
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Circuito Esecutivo di Scambio Valori e Mutuo Credito Sovrano
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white p-1.5 pr-3 rounded-2xl border border-slate-200 self-start sm:self-auto">
            <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0a1c3e] font-bold text-xs">
              {wallet?.citizen_name ? wallet.citizen_name.slice(0, 2).toUpperCase() : 'NWS'}
            </div>
            <div className="text-left text-xs pr-1">
              <p className="font-semibold text-slate-800 leading-tight truncate max-w-[140px]">
                {wallet?.citizen_name || 'Cittadino Sovrano'}
              </p>
              <p className="text-[10px] text-slate-500 font-mono">
                {wallet?.citizen_code || citizen?.citizenCode || 'NWS-CIT'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(true)}
              className="text-[11px] font-medium text-[#0a1c3e] hover:text-[#c5a880] px-2 py-1 rounded-lg hover:bg-slate-50 transition-colors ml-1 cursor-pointer border border-slate-200 whitespace-nowrap"
            >
              Cambia
            </button>
            <button
              type="button"
              onClick={handleCitizenLogout}
              title="Esci"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* LEGAL ETHICAL DISCLAIMER BANNER */}
        <div className="mb-5 bg-amber-50/80 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-amber-950">Finalità Etica e Tutela Giuridica di Baratto Solidale</p>
            <p className="text-amber-900/90 leading-relaxed text-[11px] sm:text-xs">
              Il <strong>Mondial (Ɱ)</strong> è un&apos;unità di compensazione interna per lo scambio solidale ed equo di beni e servizi tra cittadini approvati del New World State.
              <strong> Non è una valuta legale fiat</strong>, non è convertibile in denaro convenzionale e non matura interessi.
            </p>
          </div>
        </div>

        {/* MANDATORY PIN ONBOARDING ALERT */}
        {wallet && !wallet.has_pin && (
          <div className="mb-5 bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-xs text-rose-950">
              <KeyRound className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Attivazione Sicurezza Obbligatoria: Imposta il tuo PIN Dispositivo</p>
                <p className="text-rose-900/80 mt-0.5">
                  Per autorizzare pagamenti P2P o acquisti nella Bacheca Baratto è richiesto un PIN numerico personale (4–6 cifre).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openPinModal}
              className="min-h-[38px] px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              Imposta PIN Ora
            </button>
          </div>
        )}

        {/* INLINE NOTIFICATIONS & LOAD ERRORS */}
        {bannerFeedback && (
          <div
            className={`mb-5 p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
              bannerFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {bannerFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{bannerFeedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerFeedback(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => loadWalletData()}
              className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-800 font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Riprova
            </button>
          </div>
        )}

        {/* HERO WALLET CARD */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a1c3e] via-[#0f2858] to-[#08152e] text-white p-6 sm:p-8 border border-[#c5a880]/30 mb-7">
          <div className="absolute -right-8 -bottom-8 opacity-10 pointer-events-none text-[#c5a880]">
            <Coins className="w-64 h-64" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-widest text-[#c5a880] font-bold font-mono">
                  Saldo Disponibile
                </span>
                <button
                  type="button"
                  onClick={() => loadWalletData(true)}
                  disabled={isRefreshing}
                  className="text-slate-400 hover:text-white p-1 rounded-full transition-colors cursor-pointer"
                  title="Aggiorna saldo"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#c5a880]' : ''}`} />
                </button>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white font-mono tabular-nums">
                  {wallet ? wallet.balance.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
                </span>
                <span className="text-2xl sm:text-3xl font-bold text-[#c5a880]">Ɱ</span>
              </div>

              <p className="text-xs text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#c5a880]" />
                Dotazione solidale di ingresso:{' '}
                <strong className="font-mono tabular-nums">
                  {mondialConfig.initial_balance.toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 md:pt-0">
              <button
                type="button"
                onClick={() => setActiveTab('listings')}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Store className="w-4 h-4 text-[#c5a880]" />
                <span>Bacheca Baratto</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pay')}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#c5a880] hover:bg-[#b3956e] text-[#0a1c3e] font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ScanLine className="w-4 h-4" />
                <span>Paga / Scambia</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('receive')}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#c5a880]" />
                <span>Ricevi QR</span>
              </button>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs mb-2">
              <div className="flex items-center gap-2 text-slate-300">
                <Users className="w-4 h-4 text-[#c5a880]" />
                <span>
                  Obiettivo Solidale: <strong className="font-mono tabular-nums">{currentReferrals} / {referralTarget}</strong> cittadini invitati
                </span>
              </div>
              <span className="font-semibold text-[#c5a880]">
                {wallet?.referral_bonus_awarded
                  ? `✓ Bonus +${referralBonusFormatted} Ɱ Riconosciuto!`
                  : `Mancano ${Math.max(0, referralTarget - currentReferrals)} iscritti per altri +${referralBonusFormatted} Ɱ`}
              </span>
            </div>

            <div className="w-full bg-white/10 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#c5a880] to-amber-300 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${referralPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex items-center gap-1.5 p-1 bg-white rounded-2xl border border-slate-200 mb-7 overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'I Miei Baratti', icon: History, accent: '' },
            { id: 'listings', label: 'Bacheca Baratto', icon: Store, accent: 'text-[#c5a880]' },
            { id: 'pay', label: 'Paga (QR)', icon: ScanLine, accent: 'text-[#c5a880]' },
            { id: 'receive', label: 'Ricevi (QR)', icon: QrCode, accent: 'text-[#c5a880]' },
            { id: 'ledger', label: 'Registro Pubblico', icon: Globe, accent: 'text-emerald-600' },
            { id: 'referrals', label: `Inviti (+${referralBonusFormatted} Ɱ)`, icon: Users, accent: 'text-indigo-600' }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#0a1c3e] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? '' : tab.accent}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW & PERSONAL TRANSACTIONS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#0a1c3e]">Storico Operazioni Personali</h2>
                <p className="text-xs text-slate-500">
                  I beni e servizi scambiati all&apos;interno della comunità sovrana
                </p>
              </div>

              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 self-start sm:self-auto text-xs">
                <button
                  type="button"
                  onClick={() => setTxFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    txFilter === 'all' ? 'bg-[#0a1c3e] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Tutte ({transactions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTxFilter('received')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    txFilter === 'received' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Ricevuti
                </button>
                <button
                  type="button"
                  onClick={() => setTxFilter('sent')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    txFilter === 'sent' ? 'bg-amber-700 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Inviati
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
                <RefreshCw className="w-6 h-6 animate-spin text-[#c5a880] mx-auto mb-2" />
                <p className="text-xs text-slate-500">Caricamento movimenti Mondial da PostgreSQL Neon...</p>
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
                  <History className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">Nessuna transazione trovata</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Esplora la Bacheca Baratto oppure scambia valore direttamente tramite QR Code.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('listings')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#0a1c3e] text-white rounded-xl text-xs font-bold hover:bg-[#142d5c] transition-colors cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-[#c5a880]" />
                    <span>Esplora Bacheca</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('pay')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-[#0a1c3e] rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <ScanLine className="w-4 h-4" />
                    <span>Paga P2P</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {filteredTransactions.map((tx) => {
                  const isReceived = tx.receiver_code === wallet?.citizen_code;
                  return (
                    <div key={tx.tx_hash} className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                            isReceived
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {isReceived ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {isReceived ? `Da: ${tx.sender_name}` : `A: ${tx.receiver_name}`}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              {tx.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-1 mt-0.5 font-medium">{tx.description}</p>
                          <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-1 font-mono tabular-nums">
                            <span>{new Date(tx.created_at).toLocaleString('it-IT')}</span>
                            <span>•</span>
                            <span className="truncate max-w-[140px]">{tx.tx_hash}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-base font-extrabold font-mono tabular-nums ${
                            isReceived ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        >
                          {isReceived ? '+' : '-'}
                          {tx.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                        </span>
                        <div className="text-[10px] text-emerald-700 font-semibold">Convalidato ✓</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* SECURITY PIN MANAGEMENT BOX */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">PIN di Sicurezza Dispositivo (Obbligatorio)</h4>
                  <p className="text-xs text-slate-500">
                    {wallet?.has_pin
                      ? 'Il tuo PIN personale (4–6 cifre) è attivo e protegge ogni pagamento o acquisto.'
                      : 'Imposta subito il PIN a 4–6 cifre per sbloccare trasferimenti P2P e acquisti in bacheca.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openPinModal}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors self-start sm:self-auto cursor-pointer border border-slate-200 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{wallet?.has_pin ? 'Modifica PIN' : 'Imposta PIN'}</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: BACHECA BARATTO SOLIDALE */}
        {activeTab === 'listings' && (
          <BachecaBarattoPanel
            wallet={wallet}
            sessionToken={sessionToken}
            onOpenPinSetup={openPinModal}
            onPurchaseSuccess={async (result) => {
              setTransferSuccessTx(result.transaction);
              await loadWalletData(true);
              loadPublicLedger();
            }}
            onReplyToRequest={(listing: MondialListing) => {
              setRecipientCode(listing.seller_code);
              setTransferCategory(listing.category);
              setTransferAmount(String(listing.price_mondial));
              setTransferDescription(`Proposta per richiesta bacheca: ${listing.title}`.slice(0, 120));
              transferIdempRef.current = createTransferIdempotencyKey();
              setActiveTab('pay');
            }}
            onSessionExpired={handleSessionExpired}
            onNotify={showNotice}
          />
        )}

        {/* TAB 3: PAY / SCAN QR CODE */}
        {activeTab === 'pay' && (
          <div className="max-w-xl mx-auto space-y-6">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-6">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-2xl bg-[#0a1c3e] text-[#c5a880] flex items-center justify-center mx-auto mb-2">
                  <ScanLine className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-[#0a1c3e]">Paga o Scambia Valore (Mondial)</h2>
                <p className="text-xs text-slate-500">
                  Scansiona il QR code di un altro cittadino approvato oppure inserisci il suo codice
                </p>
              </div>

              {!wallet?.has_pin ? (
                <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
                  <KeyRound className="w-8 h-8 text-rose-600 mx-auto" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-rose-950">PIN Dispositivo Obbligatorio</h3>
                    <p className="text-xs text-rose-900/90">
                      Per la sicurezza del tuo saldo, imposta un PIN numerico a 4–6 cifre prima di effettuare pagamenti P2P.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openPinModal}
                    className="min-h-[42px] px-5 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs cursor-pointer"
                  >
                    Imposta PIN Adesso
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsScannerOpen(true)}
                    className="w-full py-3.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#c5a880]" />
                    <span>Apri Fotocamera per Scansionare QR</span>
                  </button>

                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="shrink-0 mx-4 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      oppure compila manualmente
                    </span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>

                  {transferError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{transferError}</span>
                    </div>
                  )}

                  <form onSubmit={handleTransferSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Codice Cittadino Destinatario *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          placeholder="es. NWS-IT-2025-0012 oppure username"
                          value={recipientCode}
                          onChange={(e) => {
                            setRecipientCode(e.target.value.toUpperCase());
                            transferIdempRef.current = createTransferIdempotencyKey();
                          }}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e] uppercase"
                        />
                        {isLookingUpRecipient && (
                          <div className="absolute right-3 top-3.5">
                            <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />
                          </div>
                        )}
                      </div>

                      {recipientLookup && (
                        <div
                          className={`mt-1.5 text-xs flex items-center gap-1.5 font-medium ${
                            recipientLookup.found ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {recipientLookup.found ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>
                                Destinatario approvato: <strong>{recipientLookup.name}</strong>
                              </span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              <span>Cittadino non trovato o non approvato nell&apos;Anagrafe Sovrana.</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Importo di Valore (Ɱ) *
                        </label>
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          Saldo: <strong>{wallet.balance.toFixed(2)} Ɱ</strong>
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={wallet.balance}
                          required
                          placeholder="0.00"
                          value={transferAmount}
                          onChange={(e) => {
                            setTransferAmount(e.target.value);
                            transferIdempRef.current = createTransferIdempotencyKey();
                          }}
                          className="w-full px-4 py-3 pr-12 rounded-xl border border-slate-200 text-lg font-bold font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0a1c3e] text-slate-900"
                        />
                        <span className="absolute right-4 top-3.5 text-lg font-bold text-[#c5a880]">Ɱ</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Categoria di Baratto Solidale *
                      </label>
                      <select
                        value={transferCategory}
                        onChange={(e) => setTransferCategory(e.target.value as BarterCategory)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a1c3e] bg-white text-slate-800"
                      >
                        {BARTER_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Causale Obbligatoria (Bene o Servizio) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="es. 3 kg di frutta biologica, 2 ore di consulenza..."
                        value={transferDescription}
                        onChange={(e) => setTransferDescription(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a1c3e] text-slate-800"
                      />
                    </div>

                    <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 space-y-2">
                      <label className="block text-xs font-bold text-amber-950 uppercase tracking-wider">
                        PIN di Sicurezza Dispositivo (4–6 cifre) *
                      </label>
                      <input
                        type="password"
                        name="nws-mondial-transfer-pin"
                        autoComplete="new-password"
                        inputMode="numeric"
                        pattern="[0-9]{4,6}"
                        maxLength={6}
                        required
                        placeholder="••••"
                        value={transferPin}
                        onChange={(e) => setTransferPin(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-4 py-2.5 rounded-xl border border-amber-300 text-center text-xl tracking-[0.3em] font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isTransferring || recipientLookup?.found === false}
                      className="w-full min-h-[46px] py-3 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                    >
                      {isTransferring ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-[#c5a880]" />
                          <span>Esecuzione trasferimento...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4 text-[#c5a880]" />
                          <span>Conferma Addebito ed Esegui Baratto</span>
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: RECEIVE VALUE / SHOW QR CODE */}
        {activeTab === 'receive' && (
          <div className="max-w-md mx-auto space-y-6">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 text-center space-y-5">
              <div className="space-y-1">
                <span className="px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#c5a880]/20 text-[#0a1c3e]">
                  Ricevi Pagamento o Valore
                </span>
                <h2 className="text-xl font-bold text-[#0a1c3e] pt-1">Mostra il tuo QR Code</h2>
                <p className="text-xs text-slate-500">
                  L&apos;altro cittadino potrà scansionarlo direttamente con la fotocamera per accreditarti i Mondial.
                </p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-slate-200 inline-block mx-auto">
                {receiveQrUrl ? (
                  <img
                    src={receiveQrUrl}
                    alt="QR Code Mondial"
                    className="w-60 h-60 mx-auto rounded-xl object-contain"
                  />
                ) : (
                  <div className="w-60 h-60 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                    <RefreshCw className="w-8 h-8 animate-spin" />
                  </div>
                )}
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                <div className="text-left font-mono text-xs min-w-0">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-sans">
                    Tuo Codice Cittadino
                  </span>
                  <span className="font-bold text-slate-800 truncate block">{wallet?.citizen_code || 'NWS-CIT'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(wallet?.citizen_code || '');
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0a1c3e] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copiato' : 'Copia'}</span>
                </button>
              </div>

              <div className="pt-2 text-left space-y-3">
                <details className="text-xs group">
                  <summary className="font-semibold text-[#0a1c3e] hover:text-[#c5a880] cursor-pointer flex items-center gap-1.5 py-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Imposta importo o causale specifica nel QR (opzionale)</span>
                  </summary>
                  <div className="pt-3 space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Importo richiesto (Ɱ)</label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Lascia vuoto per importo libero"
                        value={receiveAmount}
                        onChange={(e) => setReceiveAmount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Causale suggerita</label>
                      <input
                        type="text"
                        placeholder="es. Fornitura legna da ardere..."
                        value={receiveDescription}
                        onChange={(e) => setReceiveDescription(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PUBLIC TRANSPARENT LEDGER */}
        {activeTab === 'ledger' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#0a1c3e] flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-600" />
                  <span>Registro Pubblico Trasparente dei Baratti</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Transazioni solidali consultabili pubblicamente con codici anonimizzati a tutela della privacy
                </p>
              </div>

              <button
                type="button"
                onClick={loadPublicLedger}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                <span>Aggiorna Registro</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[650px]">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4 font-mono">ID Transazione</th>
                      <th className="py-3.5 px-4">Mittente</th>
                      <th className="py-3.5 px-4">Destinatario</th>
                      <th className="py-3.5 px-4">Categoria</th>
                      <th className="py-3.5 px-4">Causale Baratto</th>
                      <th className="py-3.5 px-4 text-right">Valore (Ɱ)</th>
                      <th className="py-3.5 px-4">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {publicLedger.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          Nessun record pubblico disponibile al momento.
                        </td>
                      </tr>
                    ) : (
                      publicLedger.map((row) => (
                        <tr key={row.tx_hash} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-medium text-slate-600">
                            {row.tx_hash.slice(0, 16)}...
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-800">{row.masked_sender}</td>
                          <td className="py-3.5 px-4 font-mono text-slate-800">{row.masked_receiver}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              {row.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 font-medium max-w-xs truncate" title={row.description}>
                            {row.description}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#0a1c3e]">
                            {row.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 font-mono tabular-nums whitespace-nowrap">
                            {new Date(row.created_at).toLocaleDateString('it-IT')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: REFERRALS / INVITATIONS */}
        {activeTab === 'referrals' && citizen && (
          <ReferralProgramPanel
            citizen={{
              ...citizen,
              citizenCode: wallet?.citizen_code || citizen.citizenCode
            }}
            sessionToken={sessionToken}
            walletReferralCount={wallet?.referral_count}
            walletBonusAwarded={wallet?.referral_bonus_awarded}
            initialBalance={mondialConfig.initial_balance}
            bonusAmount={mondialConfig.referral_bonus_amount}
            targetCount={mondialConfig.referral_target_count}
            onGoToRegister={onGoToRegister}
          />
        )}
      </div>

      {/* MODAL: CAMERA QR SCANNER */}
      {isScannerOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 relative text-white">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#c5a880]" />
                <span className="font-bold text-sm">Scansiona QR Code Cittadino</span>
              </div>
              <button
                type="button"
                onClick={() => setIsScannerOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-square w-full bg-black flex items-center justify-center overflow-hidden">
              <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />

              <div className="relative z-10 w-64 h-64 border-2 border-[#c5a880] rounded-3xl flex items-center justify-center pointer-events-none shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                <div className="w-full h-0.5 bg-red-500/80 animate-pulse" />
              </div>

              {scannerCameraError && (
                <div className="absolute inset-0 z-20 bg-slate-950/90 p-6 flex flex-col items-center justify-center text-center space-y-3">
                  <AlertCircle className="w-8 h-8 text-amber-500" />
                  <p className="text-xs text-slate-300">{scannerCameraError}</p>
                  <button
                    type="button"
                    onClick={() => setIsScannerOpen(false)}
                    className="px-4 py-2 bg-white/10 rounded-xl text-xs font-semibold hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    Chiudi e inserisci manualmente
                  </button>
                </div>
              )}
            </div>

            <div className="p-4 text-center text-xs text-slate-400">
              Inquadra il QR code generato dal dispositivo dell&apos;altro cittadino
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUCCESSFUL TRANSACTION RECEIPT */}
      {transferSuccessTx && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 border border-emerald-200 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                Baratto Confermato con Successo
              </span>
              <h3 className="text-2xl font-extrabold text-[#0a1c3e] font-mono tabular-nums">
                -{transferSuccessTx.amount.toFixed(2)} Ɱ
              </h3>
              <p className="text-xs text-slate-500">
                L&apos;importo è stato regolato e accreditato istantaneamente al destinatario.
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-left text-xs space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Destinatario:</span>
                <span className="font-bold text-slate-800">{transferSuccessTx.receiver_name}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Codice:</span>
                <span className="font-mono text-slate-700">{transferSuccessTx.receiver_code}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Categoria:</span>
                <span className="font-semibold text-slate-800">{transferSuccessTx.category}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Causale:</span>
                <span className="text-slate-800 font-medium truncate max-w-[200px]">{transferSuccessTx.description}</span>
              </div>
              <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200 text-[10px]">
                <span className="text-slate-400">ID Transazione:</span>
                <span className="font-mono text-slate-500 truncate max-w-[200px]">{transferSuccessTx.tx_hash}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTransferSuccessTx(null)}
              className="w-full py-3 rounded-xl bg-[#0a1c3e] text-white font-bold text-xs hover:bg-[#142d5c] transition-colors cursor-pointer"
            >
              Chiudi e Torna al Portafoglio
            </button>
          </div>
        </div>
      )}

      {/* MODAL: SET / UPDATE SECURITY PIN */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                {pinResetMode
                  ? 'Imposta o Reimposta PIN'
                  : wallet?.has_pin
                    ? 'Modifica PIN di Sicurezza'
                    : 'Imposta PIN di Sicurezza'}
              </h3>
              <p className="text-xs text-slate-500">
                PIN numerico obbligatorio (4–6 cifre) richiesto su ogni pagamento P2P e acquisto in bacheca.
              </p>
            </div>

            {pinError && (
              <div className="p-2.5 bg-rose-50 text-rose-800 text-xs rounded-xl border border-rose-200 text-left">
                {pinError}
              </div>
            )}

            <form onSubmit={handleSavePin} autoComplete="off" className="space-y-3 text-left">
              {wallet?.has_pin && !pinResetMode && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      PIN Attuale *
                    </label>
                    <input
                      type="password"
                      name="nws-mondial-current-pin"
                      autoComplete="new-password"
                      inputMode="numeric"
                      pattern="[0-9]{4,6}"
                      maxLength={6}
                      required
                      placeholder="••••"
                      value={currentPinInput}
                      onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-center text-lg tracking-[0.25em] font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPinResetMode(true);
                      setPinError(null);
                      setCurrentPinInput('');
                      setResetAuthSecret('');
                      setPinResetOtpMsg(null);
                      setPinResetTempPhoneCode(null);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-900 transition-colors cursor-pointer text-center"
                  >
                    Non hai mai impostato o non ricordi il vecchio PIN? Verifica via Email / Password
                  </button>
                </div>
              )}

              {wallet?.has_pin && pinResetMode && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Verifica la tua identità con un codice temporaneo inviato alla tua email oppure con la tua Password Cittadinanza.
                  </p>

                  <button
                    type="button"
                    onClick={handleRequestPinResetOtp}
                    disabled={isSendingPinResetOtp}
                    className="w-full py-2 px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5 text-sky-700" />
                    <span>
                      {isSendingPinResetOtp ? 'Invio codice in corso...' : 'Invia codice verifica via Email'}
                    </span>
                  </button>

                  {pinResetOtpMsg && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900">
                      {pinResetOtpMsg}
                      {pinResetTempPhoneCode && (
                        <div className="mt-1 font-mono font-bold text-xs text-[#0a1c3e]">
                          Codice: {pinResetTempPhoneCode}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Codice Email o Password Cittadinanza *
                    </label>
                    <input
                      type="text"
                      name="nws-mondial-pin-reset-code"
                      autoComplete="one-time-code"
                      required
                      placeholder="es. NWS-123456 oppure password"
                      value={resetAuthSecret}
                      onChange={(e) => setResetAuthSecret(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e] bg-white"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPinResetMode(false);
                      setPinError(null);
                      setResetAuthSecret('');
                    }}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    ← Torna a inserimento con PIN attuale
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Nuovo PIN (4–6 cifre) *
                </label>
                <input
                  type="password"
                  name="nws-mondial-new-pin"
                  autoComplete="new-password"
                  inputMode="numeric"
                  pattern="[0-9]{4,6}"
                  maxLength={6}
                  required
                  placeholder="••••"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-center text-lg tracking-[0.25em] font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Conferma Nuovo PIN *
                </label>
                <input
                  type="password"
                  name="nws-mondial-confirm-pin"
                  autoComplete="new-password"
                  inputMode="numeric"
                  pattern="[0-9]{4,6}"
                  maxLength={6}
                  required
                  placeholder="••••"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-center text-lg tracking-[0.25em] font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPinModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={isSavingPin}
                  className="flex-1 py-2.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSavingPin ? 'Salvataggio...' : 'Salva PIN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loginModalNode}
    </div>
  );
}
