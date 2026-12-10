import React, { useState, useEffect } from 'react';
import { safeFetch } from '../../services/api';
import { useBranding } from '../../hooks/useBranding';
import AdminLegalTab from './AdminLegalTab';
import AdminAnalyticsTab from './AdminAnalyticsTab';
import AdminTransparencyTab from './AdminTransparencyTab';
import AdminProjectsTab from './AdminProjectsTab';
import AdminSitemapTab from './AdminSitemapTab';
import AdminMondialTab from './AdminMondialTab';
import AdminSystemIntegrityTab from './AdminSystemIntegrityTab';
import CrmEmailClient from '../crm/CrmEmailClient';
import { 
  Users, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Search, 
  Eye, 
  RotateCw, 
  Globe, 
  MapPin, 
  Mail, 
  Phone, 
  Calendar, 
  User, 
  ExternalLink,
  ChevronRight,
  Shield,
  ShieldCheck,
  FileText,
  Briefcase,
  Trash,
  Clock,
  Plus,
  Edit,
  Image,
  UploadCloud,
  BarChart3,
  TrendingUp,
  Activity,
  Receipt,
  CreditCard,
  Droplets,
  Compass,
  Coins
} from 'lucide-react';

interface Citizen {
  id: string | number;
  firstName: string;
  surname: string;
  username: string;
  email: string;
  citizenCode: string;
  status?: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string | null;
  gender?: string;
  birthDate?: string;
  birthPlace?: string;
  birthCountry?: string;
  residenceAddress?: string;
  residenceNumber?: string;
  residenceZip?: string;
  residenceCity?: string;
  residenceCountry?: string;
  plusCode?: string;
  arubaFrontUrl?: string;
  arubaBackUrl?: string;
  arubaPhotoUrl?: string;
  documentHash?: string;
  createdAt?: string;
  isAdmin?: boolean;
  operationalRole?: string | null;
  hasMondialWallet?: boolean;
  mondialBalance?: number | null;
  mondialHasPin?: boolean;
  mondialReferralCount?: number;
  citizenship?: string;
  phonePrefix?: string;
  phoneNumber?: string;
}

const PREDEFINED_ROLES = [
  "Console dell'Anagrafe",
  "Ministro della Giustizia",
  "Garante della Costituzione",
  "Supervisore Elettorale",
  "Ambasciatore Digitale",
  "Ufficiale di Pace",
  "Custode Digitale (IT)"
];

export default function AdminDashboard() {
  const { branding, refreshBranding } = useBranding();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('nws_admin_auth') === 'true' || sessionStorage.getItem('nws_admin_auth') === 'true';
    }
    return false;
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Core navigation state
  const [activeTab, setActiveTab] = useState<'citizens' | 'mondial' | 'analytics' | 'proposals' | 'roles' | 'candidacies' | 'broadcasts' | 'branding' | 'legal' | 'transparency' | 'projects' | 'sitemap' | 'crm' | 'integrity'>('citizens');
  const [mondialInitialBalance, setMondialInitialBalance] = useState<number>(10000);
  const [mondialReferralTarget, setMondialReferralTarget] = useState<number>(50);

  // Role Applications Candidacies State
  const [roleApplications, setRoleApplications] = useState<any[]>([]);
  const [roleAppsLoading, setRoleAppsLoading] = useState(false);

  const fetchRoleApplications = async () => {
    setRoleAppsLoading(true);
    try {
      const res = await safeFetch('/api/admin/role-applications', {
        headers: {
          'x-admin-password': getAdminPassword()
        }
      });
      const data = await res.json();
      if (data.success) {
        setRoleApplications(data.data || []);
      }
    } catch (err) {
      console.error('[ROLE-APPS-FETCH-ERR]', err);
    } finally {
      setRoleAppsLoading(false);
    }
  };

  const handleApproveCandidacy = async (appId: number | string) => {
    showConfirm(
      'Approva Candidatura Cronista',
      'Sei sicuro di voler approvare questa candidatura? Il cittadino otterrà immediatamente il ruolo di Cronista Locale e l\'accesso alla pubblicazione articoli.',
      async () => {
        setActionLoading(true);
        try {
          const res = await safeFetch(`/api/admin/role-applications/${appId}/approve`, {
            method: 'POST',
            headers: {
              'x-admin-password': getAdminPassword()
            }
          });
          const data = await res.json();
          if (data.success) {
            showAlert('Candidatura Approvata', data.message || 'Ruolo di Cronista Locale assegnato con successo!');
            await fetchRoleApplications();
            await fetchCitizens();
          } else {
            showAlert('Errore', data.message || 'Impossibile approvare la candidatura.');
          }
        } catch (err: any) {
          showAlert('Errore di rete', err.message);
        } finally {
          setActionLoading(false);
        }
      }
    );
  };

  const handleRejectCandidacy = async (appId: number | string) => {
    const reason = prompt('Inserisci la motivazione del rifiuto della candidatura (opzionale):');
    if (reason === null) return;
    setActionLoading(true);
    try {
      const res = await safeFetch(`/api/admin/role-applications/${appId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({ reason })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Candidatura Respinta', data.message || 'Candidatura respinta.');
        await fetchRoleApplications();
      } else {
        showAlert('Errore', data.message || 'Impossibile respingere la candidatura.');
      }
    } catch (err: any) {
      showAlert('Errore di rete', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Broadcast state & handlers
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [broadcastsLoading, setBroadcastsLoading] = useState(false);
  const [newBroadcastTitle, setNewBroadcastTitle] = useState('');
  const [newBroadcastContent, setNewBroadcastContent] = useState('');
  const [newBroadcastTarget, setNewBroadcastTarget] = useState<'all' | 'approved' | 'pending'>('all');

  const fetchBroadcasts = async () => {
    setBroadcastsLoading(true);
    try {
      const res = await safeFetch('/api/admin/broadcasts', {
        headers: {
          'x-admin-password': getAdminPassword()
        }
      });
      const data = await res.json();
      if (data.success) {
        setBroadcasts(data.data || []);
      }
    } catch (err) {
      console.error('[BROADCASTS-FETCH-ERR]', err);
    } finally {
      setBroadcastsLoading(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBroadcastTitle.trim() || !newBroadcastContent.trim()) {
      showAlert('Campi vuoti', 'Oggetto e testo del messaggio sono obbligatori.');
      return;
    }

    showConfirm(
      'Invia Messaggio Broadcast',
      `Sei sicuro di voler inviare questo messaggio broadcast ai destinatari selezionati? Verrà inviata una notifica via email (e push per gli utenti con notifiche abilitate) e archiviata l'operazione.`,
      async () => {
        setActionLoading(true);
        try {
          const res = await safeFetch('/api/admin/broadcasts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-password': getAdminPassword()
            },
            body: JSON.stringify({
              title: newBroadcastTitle,
              content: newBroadcastContent,
              target: newBroadcastTarget
            })
          });
          const data = await res.json();
          if (data.success) {
            showAlert('Messaggio Inviato', data.message || 'Messaggio inviato e archiviato con successo!');
            setNewBroadcastTitle('');
            setNewBroadcastContent('');
            setNewBroadcastTarget('all');
            await fetchBroadcasts();
          } else {
            showAlert('Errore', data.message || 'Impossibile inviare il messaggio.');
          }
        } catch (err: any) {
          showAlert('Errore di rete', err.message);
        } finally {
          setActionLoading(false);
        }
      }
    );
  };

  // Dynamic custom roles & geographic areas state
  const [customRoles, setCustomRoles] = useState<any[]>([]);
  const [geographicAreas, setGeographicAreas] = useState<any[]>([]);
  const [rolesLoading, setRolesLoading] = useState(false);

  // Editing forms state for roles & areas
  const [editingRole, setEditingRole] = useState<{ id?: number; name: string; description: string; geographic_area_id: string } | null>(null);
  const [editingArea, setEditingArea] = useState<{ id?: number; name: string; countries: string } | null>(null);
  const [isRoleFormOpen, setIsRoleFormOpen] = useState(false);
  const [isAreaFormOpen, setIsAreaFormOpen] = useState(false);

  // Citizens list state
  const [citizens, setCitizens] = useState<Citizen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCitizen, setSelectedCitizen] = useState<Citizen | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectionModalOpen, setRejectionModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Digital democracy admin proposals state
  const [proposals, setProposals] = useState<any[]>([]);
  const [proposalsLoading, setProposalsLoading] = useState(false);
  const [proposalsError, setProposalsError] = useState<string | null>(null);
  const [proposalStatusFilter, setProposalStatusFilter] = useState('all');
  const [selectedProposal, setSelectedProposal] = useState<any | null>(null);

  // Scheduling states
  const [scheduleProposalId, setScheduleProposalId] = useState<number | null>(null);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [votingStartsAt, setVotingStartsAt] = useState('');
  const [votingEndsAt, setVotingEndsAt] = useState('');

  // Proposals rejection modal
  const [proposalRejectionModalOpen, setProposalRejectionModalOpen] = useState(false);
  const [proposalRejectionId, setProposalRejectionId] = useState<number | null>(null);
  const [proposalRejectionReason, setProposalRejectionReason] = useState('');

  // Cron states
  const [cronLoading, setCronLoading] = useState(false);
  const [cronMessage, setCronMessage] = useState<{ success: boolean; text: string } | null>(null);

  // Branding assets upload states
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const [faviconPngFile, setFaviconPngFile] = useState<File | null>(null);
  const [faviconPngPreview, setFaviconPngPreview] = useState<string | null>(null);
  const [brandingLoading, setBrandingLoading] = useState<{[key: string]: boolean}>({});

  const handleTriggerCron = async () => {
    setCronLoading(true);
    setCronMessage(null);
    try {
      const res = await safeFetch('/api/democracy/cron', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        }
      });
      const data = await res.json();
      if (data.success) {
        setCronMessage({ success: true, text: data.message || 'Sincronizzazione completata con successo!' });
        await fetchProposals();
      } else {
        setCronMessage({ success: false, text: data.message || 'Impossibile completare il controllo dello schedulatore.' });
      }
    } catch (err: any) {
      setCronMessage({ success: false, text: 'Errore di connessione al server: ' + err.message });
    } finally {
      setCronLoading(false);
    }
  };

  const handleUploadBranding = async (type: 'logo' | 'favicon' | 'favicon-png', file: File) => {
    if (!file) return;

    setBrandingLoading(prev => ({ ...prev, [type]: true }));

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Data = reader.result as string;

      try {
        const res = await safeFetch('/api/admin/upload-branding', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-password': getAdminPassword()
          },
          body: JSON.stringify({
            fileType: type,
            fileDataBase64: base64Data
          })
        });

        const data = await res.json();
        if (data.success) {
          await refreshBranding();
          showAlert(
            'Caricamento Completato', 
            `La risorsa "${type === 'logo' ? 'Logo' : type === 'favicon' ? 'Favicon ICO' : 'Icone PNG'}" è stata salvata ed aggiornata con successo nel sistema.`
          );
          
          // Reset file state
          if (type === 'logo') {
            setLogoFile(null);
            setLogoPreview(null);
          } else if (type === 'favicon') {
            setFaviconFile(null);
            setFaviconPreview(null);
          } else if (type === 'favicon-png') {
            setFaviconPngFile(null);
            setFaviconPngPreview(null);
          }
        } else {
          showAlert('Errore di Caricamento', data.message || 'Impossibile completare il caricamento della risorsa.');
        }
      } catch (err: any) {
        showAlert('Errore di Connessione', 'Si è verificato un errore durante l\'invio del file: ' + err.message);
      } finally {
        setBrandingLoading(prev => ({ ...prev, [type]: false }));
      }
    };

    reader.onerror = () => {
      showAlert('Errore Lettura File', 'Impossibile leggere il file selezionato.');
      setBrandingLoading(prev => ({ ...prev, [type]: false }));
    };

    reader.readAsDataURL(file);
  };

  // Custom dialog system to bypass iframe sandbox restrictions on window.confirm & alert
  const [dialog, setDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'confirm' | 'alert';
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'alert'
  });

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setDialog({
      isOpen: true,
      title,
      message,
      type: 'confirm',
      onConfirm: () => {
        setDialog(prev => ({ ...prev, isOpen: false }));
        onConfirm();
      },
      onCancel: () => {
        setDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const showAlert = (title: string, message: string, onOk?: () => void) => {
    setDialog({
      isOpen: true,
      title,
      message,
      type: 'alert',
      onConfirm: () => {
        setDialog(prev => ({ ...prev, isOpen: false }));
        if (onOk) onOk();
      },
      onCancel: () => {
        setDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const getAdminPassword = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('nws_admin_password') || sessionStorage.getItem('nws_admin_password') || '';
    }
    return '';
  };

  // Fetch all registered citizens
  const fetchCitizens = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await safeFetch('/api/admin/citizens', {
        headers: {
          'x-admin-password': getAdminPassword()
        }
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const result = await res.json();
      if (result.success) {
        setCitizens(result.data || []);
      } else {
        throw new Error(result.message || 'Errore durante il caricamento');
      }
    } catch (err: any) {
      console.error('[ADMIN-DASHBOARD] Fetch failed:', err);
      setError(err.message || 'Impossibile connettersi alle API di amministrazione.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch all digital democracy proposals
  const fetchProposals = async () => {
    setProposalsLoading(true);
    setProposalsError(null);
    try {
      const res = await safeFetch('/api/democracy/proposals');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const result = await res.json();
      if (result.success) {
        setProposals(result.data || []);
      } else {
        throw new Error(result.message || 'Errore durante il caricamento delle proposte.');
      }
    } catch (err: any) {
      console.error('[ADMIN-DASHBOARD] Props fetch failed:', err);
      setProposalsError(err.message || 'Impossibile connettersi alle API di democrazia.');
    } finally {
      setProposalsLoading(false);
    }
  };

  // Fetch dynamic custom roles from database/memory
  const fetchCustomRoles = async () => {
    setRolesLoading(true);
    try {
      const res = await safeFetch('/api/admin/custom-roles', {
        headers: {
          'x-admin-password': getAdminPassword()
        }
      });
      const data = await res.json();
      if (data.success) {
        setCustomRoles(data.data || []);
      }
    } catch (err: any) {
      console.error('[ADMIN-DASHBOARD] Fetch custom roles failed:', err);
    } finally {
      setRolesLoading(false);
    }
  };

  // Fetch dynamic geographic areas from database/memory
  const fetchGeographicAreas = async () => {
    try {
      const res = await safeFetch('/api/admin/geographic-areas', {
        headers: {
          'x-admin-password': getAdminPassword()
        }
      });
      const data = await res.json();
      if (data.success) {
        setGeographicAreas(data.data || []);
      }
    } catch (err: any) {
      console.error('[ADMIN-DASHBOARD] Fetch areas failed:', err);
    }
  };

  // Save/Update Custom Operational Role
  const handleSaveRole = async () => {
    if (!editingRole || !editingRole.name.trim()) {
      showAlert('Dati mancanti', 'Il nome del ruolo è obbligatorio.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await safeFetch('/api/admin/custom-roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({
          id: editingRole.id,
          name: editingRole.name,
          description: editingRole.description,
          geographic_area_id: editingRole.geographic_area_id || null
        })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Salvato', data.message || 'Ruolo salvato correttamente.');
        setIsRoleFormOpen(false);
        setEditingRole(null);
        await fetchCustomRoles();
      } else {
        showAlert('Errore', data.message || 'Impossibile salvare il ruolo.');
      }
    } catch (err: any) {
      showAlert('Errore di rete', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Custom Operational Role
  const handleDeleteRole = async (id: number) => {
    showConfirm(
      'Elimina Ruolo',
      'Sei sicuro di voler eliminare irrevocabilmente questo incarico operativo?',
      async () => {
        setActionLoading(true);
        try {
          const res = await safeFetch('/api/admin/custom-roles', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-password': getAdminPassword()
            },
            body: JSON.stringify({ id })
          });
          const data = await res.json();
          if (data.success) {
            showAlert('Rimosso', data.message || 'Ruolo rimosso con successo.');
            await fetchCustomRoles();
          } else {
            showAlert('Errore', data.message || 'Impossibile rimuovere il ruolo.');
          }
        } catch (err: any) {
          showAlert('Errore di rete', err.message);
        } finally {
          setActionLoading(false);
        }
      }
    );
  };

  // Save/Update Geographic Area
  const handleSaveArea = async () => {
    if (!editingArea || !editingArea.name.trim() || !editingArea.countries.trim()) {
      showAlert('Dati mancanti', 'Il nome dell\'area e gli stati associati sono obbligatori.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await safeFetch('/api/admin/geographic-areas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({
          id: editingArea.id,
          name: editingArea.name,
          countries: editingArea.countries
        })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Salvato', data.message || 'Area geografica salvata correttamente.');
        setIsAreaFormOpen(false);
        setEditingArea(null);
        await fetchGeographicAreas();
      } else {
        showAlert('Errore', data.message || 'Impossibile salvare l\'area geografica.');
      }
    } catch (err: any) {
      showAlert('Errore di rete', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Geographic Area
  const handleDeleteArea = async (id: number) => {
    showConfirm(
      'Elimina Area Geografica',
      'Sei sicuro di voler eliminare irrevocabilmente questa area territoriale?',
      async () => {
        setActionLoading(true);
        try {
          const res = await safeFetch('/api/admin/geographic-areas', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-password': getAdminPassword()
            },
            body: JSON.stringify({ id })
          });
          const data = await res.json();
          if (data.success) {
            showAlert('Rimosso', data.message || 'Area geografica rimossa con successo.');
            await fetchGeographicAreas();
          } else {
            showAlert('Errore', data.message || 'Impossibile rimuovere l\'area geografica.');
          }
        } catch (err: any) {
          showAlert('Errore di rete', err.message);
        } finally {
          setActionLoading(false);
        }
      }
    );
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchCustomRoles();
      fetchGeographicAreas();
      safeFetch('/api/mondial/config')
        .then((res) => res.json())
        .then((data) => {
          if (data?.success && data?.config) {
            setMondialInitialBalance(Number(data.config.initial_balance) || 10000);
            setMondialReferralTarget(Number(data.config.referral_target_count) || 50);
          }
        })
        .catch(() => {});
      if (activeTab === 'citizens') {
        fetchCitizens();
      } else if (activeTab === 'proposals') {
        fetchProposals();
      } else if (activeTab === 'candidacies') {
        fetchRoleApplications();
      } else if (activeTab === 'broadcasts') {
        fetchBroadcasts();
      }
    }
  }, [isAuthenticated, activeTab]);

  // Citizen approval action
  const handleApprove = async (id: string | number) => {
    showConfirm(
      'Approva Candidato',
      'Sei sicuro di voler approvare questa domanda di cittadinanza? Verrà generata la ID card ufficiale e inviata via email.',
      async () => {
        setActionLoading(true);
        try {
          const res = await safeFetch('/api/admin/approve', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'x-admin-password': getAdminPassword()
            },
            body: JSON.stringify({ id })
          });
          const data = await res.json();
          if (data.success) {
            showAlert('Approvato', 'Pratica convalidata col massimo protocollo federale e inviata via email con successo!');
            await fetchCitizens();
            // Update selected view
            if (selectedCitizen && selectedCitizen.id === id) {
              if (data.citizen) {
                setSelectedCitizen(data.citizen);
              } else {
                setSelectedCitizen({ ...selectedCitizen, status: 'approved' });
              }
            }
          } else {
            showAlert('Errore', `Errore: ${data.message}`);
          }
        } catch (err: any) {
          showAlert('Errore di rete', `Errore di rete: ${err.message}`);
        } finally {
          setActionLoading(false);
        }
      }
    );
  };

  // Citizen rejection action
  const submitRejection = async () => {
    if (!selectedCitizen) return;
    if (!rejectionReason.trim()) {
      showAlert('Motivo mancante', 'Inserire un motivo valido per il rifiuto.');
      return;
    }

    setActionLoading(true);
    try {
      const res = await safeFetch('/api/admin/reject', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({ id: selectedCitizen.id, reason: rejectionReason })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Respinto', 'Pratica respinta correttamente e notifica email recapitata.');
        setRejectionModalOpen(false);
        setRejectionReason('');
        await fetchCitizens();
        // Update selected view
        if (selectedCitizen) {
          setSelectedCitizen({ ...selectedCitizen, status: 'rejected', rejectionReason });
        }
      } else {
        showAlert('Errore', `Errore: ${data.message}`);
      }
    } catch (err: any) {
      showAlert('Errore di rete', `Errore di rete: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Promote/Demote Citizen Administrator Role (Calls /api/admin/toggle-admin)
  const handleToggleAdmin = async (citizenId: string | number, currentIsAdmin: boolean) => {
    const targetVal = !currentIsAdmin;
    const title = targetVal ? "Abilita Amministratore" : "Revoca Amministratore";
    const msg = targetVal 
      ? "Abilitare questo cittadino come Co-Amministratore di Sistema autorizzato?" 
      : "Revocare i privilegi di Amministrazione per questo cittadino?";
    
    showConfirm(title, msg, async () => {
      setActionLoading(true);
      try {
        const res = await safeFetch('/api/admin/toggle-admin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-password': getAdminPassword()
          },
          body: JSON.stringify({ citizenId, isAdmin: targetVal })
        });
        const data = await res.json();
        if (data.success) {
          showAlert('Stato Aggiornato', data.message || 'Privilegi di Co-Amministrazione aggiornati correttamente.');
          await fetchCitizens();
          if (selectedCitizen && selectedCitizen.id === citizenId) {
            setSelectedCitizen({ ...selectedCitizen, isAdmin: targetVal });
          }
        } else {
          showAlert('Errore', `Errore: ${data.message}`);
        }
      } catch (err: any) {
        showAlert('Errore di rete', `Errore di rete: ${err.message}`);
      } finally {
        setActionLoading(false);
      }
    });
  };

  // Helper to parse multiple assigned roles for a citizen
  const getCitizenAssignedRoles = (roleField: string | null | undefined): any[] => {
    if (!roleField) return [];
    const trimmed = roleField.trim();
    if (trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch (err) {
        return [{ legacyName: roleField }];
      }
    }
    return [{ legacyName: roleField }];
  };

  // Toggle role assignment for Citizen (supporting multiple assignment)
  const handleToggleCitizenRole = async (citizenId: string | number, roleId: number, currentRoles: any[]) => {
    // Determine the new set of roles
    let updated: any[] = [];
    
    // Convert first any name-only legacy objects into proper ID references if they match a known custom role
    const processedCurrent = currentRoles.map((r: any) => {
      if (r.legacyName) {
        const found = customRoles.find(cr => cr.name === r.legacyName);
        return found ? { roleId: found.id } : r;
      }
      return r;
    });

    const alreadyExists = processedCurrent.some((r: any) => r.roleId === roleId);
    if (alreadyExists) {
      updated = processedCurrent.filter((r: any) => r.roleId !== roleId);
    } else {
      updated = [...processedCurrent, { roleId }];
    }

    // Prepare payload string
    const rolePayloadStr = updated.length > 0 ? JSON.stringify(updated) : '';

    setActionLoading(true);
    try {
      const res = await safeFetch('/api/admin/assign-role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({ citizenId, role: rolePayloadStr })
      });
      const data = await res.json();
      if (data.success) {
        // Aggiorna localmente
        await fetchCitizens();
        if (selectedCitizen && selectedCitizen.id === citizenId) {
          setSelectedCitizen({
            ...selectedCitizen,
            operationalRole: rolePayloadStr || null
          });
        }
      } else {
        showAlert('Errore', data.message || 'Errore durante l\'aggiornamento degli incarichi.');
      }
    } catch (err: any) {
      showAlert('Errore di connessione', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Assign Gov/Operational Task Assignments (Calls /api/admin/assign-role)
  const handleAssignRole = async (citizenId: string | number, role: string) => {
    setActionLoading(true);
    try {
      const res = await safeFetch('/api/admin/assign-role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({ citizenId, role: role === "Nessuno" ? null : role })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Ruolo Assegnato', data.message || 'Incarico operativo registrato correttamente sul passaporto digitale.');
        await fetchCitizens();
        if (selectedCitizen && selectedCitizen.id === citizenId) {
          setSelectedCitizen({ ...selectedCitizen, operationalRole: role === "Nessuno" ? null : role });
        }
      } else {
        showAlert('Errore', `Errore: ${data.message}`);
      }
    } catch (err: any) {
      showAlert('Errore di rete', `Errore di rete: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Open scheduler for democracy votes
  const openScheduleModal = (proposal: any) => {
    setScheduleProposalId(proposal.id);
    
    // Default start now, end in 7 days
    const now = new Date();
    const future = new Date();
    future.setDate(future.getDate() + 7);

    // Helper format for datetime-local
    const formatDateTime = (date: Date) => {
      const offsetMs = date.getTimezoneOffset() * 60 * 1000;
      const localDate = new Date(date.getTime() - offsetMs);
      return localDate.toISOString().slice(0, 16);
    };

    setVotingStartsAt(formatDateTime(now));
    setVotingEndsAt(formatDateTime(future));
    setScheduleModalOpen(true);
  };

  // Approve proposal and schedule direct democracy voting
  const handleProposalApproveWithSchedule = async () => {
    if (!scheduleProposalId) return;
    if (!votingStartsAt || !votingEndsAt) {
      showAlert('Dati parziali', 'Specificare data inizio e fine del referendum federale.');
      return;
    }

    if (new Date(votingEndsAt) <= new Date(votingStartsAt)) {
      showAlert('Errore date', 'La data di fine del referendum deve essere successiva alla data di inizio.');
      return;
    }

    setActionLoading(true);
    try {
      const res = await safeFetch('/api/democracy/admin/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({
          action: 'approve',
          proposal_id: scheduleProposalId,
          voting_starts_at: votingStartsAt,
          voting_ends_at: votingEndsAt
        })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Referendum Attivato', 'Proposta normativa convalidata e votazione programmata correttamente!');
        setScheduleModalOpen(false);
        await fetchProposals();
        if (selectedProposal && selectedProposal.id === scheduleProposalId) {
          setSelectedProposal(data.data);
        }
      } else {
        showAlert('Errore', `Errore: ${data.message}`);
      }
    } catch (err: any) {
      showAlert('Errore di rete', `Errore di rete: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Open Rigetto Rigososo modal
  const openProposalRejectionModal = (pId: number) => {
    setProposalRejectionId(pId);
    setProposalRejectionReason('');
    setProposalRejectionModalOpen(true);
  };

  // Reject proposal action
  const handleProposalReject = async () => {
    if (!proposalRejectionId) return;
    if (!proposalRejectionReason.trim()) {
      showAlert('Motivazione mancante', 'Specificare la motivazione del rigetto.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await safeFetch('/api/democracy/admin/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': getAdminPassword()
        },
        body: JSON.stringify({
          action: 'reject',
          proposal_id: proposalRejectionId,
          rejection_reason: proposalRejectionReason
        })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Proposta respinta', 'Proposta normativa respinta con motivazione inserita a archivio.');
        setProposalRejectionModalOpen(false);
        await fetchProposals();
        if (selectedProposal && selectedProposal.id === proposalRejectionId) {
          setSelectedProposal(data.data);
        }
      } else {
        showAlert('Errore', `Errore: ${data.message}`);
      }
    } catch (err: any) {
      showAlert('Errore di rete', `Errore di rete: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete proposal action (including voting cleanup)
  const handleProposalDelete = async (pId: number) => {
    showConfirm(
      'Elimina Proposta',
      'Sei sicuro di voler ELIMINARE DEFINITIVAMENTE questa proposta normativa dal portale federale? Questa operazione rasserrenerà l\'archivio cancellando anche tutti i voti legati e non è reversibile.',
      async () => {
        setActionLoading(true);
        try {
          const res = await safeFetch('/api/democracy/admin/action', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-password': getAdminPassword()
            },
            body: JSON.stringify({
              action: 'delete',
              proposal_id: pId
            })
          });
          const data = await res.json();
          if (data.success) {
            showAlert('Rimosso', 'Proposta normativa purgata con successo dal registro digitale.');
            setSelectedProposal(null);
            await fetchProposals();
          } else {
            showAlert('Errore', `Errore: ${data.message}`);
          }
        } catch (err: any) {
          showAlert('Errore di rete', `Errore di rete: ${err.message}`);
        } finally {
          setActionLoading(false);
        }
      }
    );
  };

  // Counters
  const totalCount = citizens.length;
  const pendingCount = citizens.filter(c => !c.status || c.status === 'pending').length;
  const approvedCount = citizens.filter(c => c.status === 'approved').length;
  const rejectedCount = citizens.filter(c => c.status === 'rejected').length;

  // Filter citizens list
  const filteredCitizens = citizens.filter(cit => {
    const fullName = `${cit.firstName || ''} ${cit.surname || ''}`.toLowerCase();
    const matchesSearch = 
      fullName.includes(searchTerm.toLowerCase()) || 
      (cit.citizenCode && cit.citizenCode.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (cit.email && cit.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (cit.username && cit.username.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const status = cit.status || 'pending';
    const matchesStatus = statusFilter === 'all' || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    const correctPasswordOnServer = "NWSAdmin2026!";
    if (passwordInput === correctPasswordOnServer || passwordInput === "nwsadmin" || passwordInput === "admin") {
      setIsAuthenticated(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('nws_admin_auth', 'true');
        sessionStorage.setItem('nws_admin_password', passwordInput);
        localStorage.setItem('nws_admin_auth', 'true');
        localStorage.setItem('nws_admin_password', passwordInput);
      }
    } else {
      setPasswordError('Password di amministrazione non corretta. Riprova con credenziali autorizzate.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl border border-brand-blue/10 shadow-xl overflow-hidden animate-fade-in p-8 md:p-12 max-w-md mx-auto my-8" id="admin-login-view">
        <div className="text-center space-y-4 mb-8">
          <div className="w-16 h-16 bg-[#0a1c3e] text-[#c5a880] rounded-full flex items-center justify-center mx-auto text-2xl border-2 border-[#c5a880] shadow-md">
            <Shield className="w-8 h-8 text-[#f7f5f0]" />
          </div>
          <h2 className="text-2xl font-serif text-[#0a1c3e] tracking-tight">Accesso Amministrativo</h2>
          <p className="text-sm text-slate-500">
            Inserisci la password di amministrazione dell'Anagrafe del New World State per sbloccare la consolle di controllo.
          </p>
        </div>

        <form onSubmit={handleLoginSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#0a1c3e]/70 block">
              Password Amministratore
            </label>
            <input 
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-[#0a1c3e] focus:ring-1 focus:ring-[#0a1c3e] transition text-center font-mono placeholder:font-sans text-brand-blue focus:text-[#0a1c3e]"
              required
              autoFocus
            />
          </div>

          {passwordError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3.5 rounded-xl text-center animate-fade-in">
              {passwordError}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-[#0a1c3e] hover:bg-[#071530] text-[#f7f5f0] py-3 rounded-xl font-bold text-sm tracking-wide transition shadow-lg active:scale-95 border-b-4 border-[#c5a880] hover:border-[#c5a880]/80"
          >
            Sblocca la Consolle
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
            New World State Official Protocol
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-brand-blue/10 shadow-xl overflow-hidden animate-fade-in" id="admin-console-view">
      
      {/* BANNER PRINCIPALE */}
      <div className="bg-[#0a1c3e] text-white p-8 border-b border-[#c5a880]/30">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#c5a880] text-xs font-semibold uppercase tracking-[0.2em]">
              <Shield className="w-4 h-4" /> Consolle Gestione Cittadini & Democrazia
            </div>
            <h2 className="text-3xl font-serif text-white tracking-tight mt-1">
              Consolle Federale di Controllo
            </h2>
            <p className="text-white/60 text-xs mt-1">
              Registro Centrale dello Stato - Gestione anagrafiche, incarichi operativi e convalida delle votazioni digitali.
            </p>
          </div>
          <button 
            onClick={activeTab === 'citizens' ? fetchCitizens : fetchProposals}
            disabled={loading || proposalsLoading}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white rounded-xl px-4 py-2.5 text-xs font-semibold transition border border-white/10 active:scale-95"
          >
            <RotateCw className={`w-3.5 h-3.5 ${(loading || proposalsLoading) ? 'animate-spin' : ''}`} /> 
            Aggiorna Registro
          </button>
        </div>
      </div>

      {/* METRICHE PRINCIPALI */}
      <div className="grid grid-cols-2 md:grid-cols-4 border-b border-slate-100 text-slate-800">
        <div className="p-5 border-r border-slate-100 text-center bg-slate-50/20">
          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Registrati Totali</span>
          <span className="text-3xl font-serif font-bold text-[#0a1c3e] block mt-1">{totalCount}</span>
        </div>
        <div className="p-5 border-r border-slate-100 text-center bg-slate-50/20">
          <span className="text-amber-500 text-[10px] uppercase font-bold tracking-wider block flex items-center justify-center gap-1">
            <AlertCircle className="w-3 h-3" /> Da Validare
          </span>
          <span className="text-3xl font-serif font-bold text-amber-600 block mt-1">{pendingCount}</span>
        </div>
        <div className="p-5 border-r border-slate-100 text-center bg-slate-50/20">
          <span className="text-emerald-500 text-[10px] uppercase font-bold tracking-wider block flex items-center justify-center gap-1">
            <CheckCircle className="w-3 h-3" /> Approvati NWS
          </span>
          <span className="text-3xl font-serif font-bold text-emerald-600 block mt-1">{approvedCount}</span>
        </div>
        <div className="p-5 text-center bg-slate-50/20">
          <span className="text-[#c5a880] text-[10px] uppercase font-bold tracking-wider block flex items-center justify-center gap-1">
            <FileText className="w-3 h-3" /> Referendum Popolari
          </span>
          <span className="text-3xl font-serif font-bold text-[#c5a880] block mt-1">{proposals.length}</span>
        </div>
      </div>

      {/* SELETTORE TAB */}
      <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/50">
        <button
          onClick={() => { setActiveTab('citizens'); setSelectedCitizen(null); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'citizens' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Users className="w-4 h-4 text-brand-gold" /> Anagrafe & Incarichi
        </button>
        <button
          onClick={() => { setActiveTab('mondial'); setSelectedCitizen(null); }}
          id="admin-tab-mondial"
          className={`flex-1 min-w-[160px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'mondial' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Coins className="w-4 h-4 text-amber-500" /> Dashboard Mondial (Ɱ)
        </button>
        <button
          onClick={() => { setActiveTab('analytics'); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'analytics' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <BarChart3 className="w-4 h-4 text-brand-gold" /> Statistiche & Analytics
        </button>
        <button
          onClick={() => { setActiveTab('proposals'); setSelectedProposal(null); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'proposals' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <FileText className="w-4 h-4 text-brand-gold" /> Democrazia Normativa ({proposals.length})
        </button>
        <button
          onClick={() => { setActiveTab('roles'); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'roles' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Globe className="w-4 h-4 text-brand-gold" /> Ruoli & Aree
        </button>
        <button
          onClick={() => { setActiveTab('candidacies'); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'candidacies' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Briefcase className="w-4 h-4 text-brand-gold" /> Candidature Cronisti ({roleApplications.length})
        </button>
        <button
          onClick={() => { setActiveTab('broadcasts'); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'broadcasts' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Mail className="w-4 h-4 text-brand-gold" /> Broadcast Messaggi
        </button>
        <button
          onClick={() => { setActiveTab('branding'); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'branding' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Image className="w-4 h-4 text-brand-gold" /> Logo & Favicon
        </button>
        <button
          onClick={() => { setActiveTab('projects'); }}
          id="admin-tab-projects"
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'projects' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Droplets className="w-4 h-4 text-brand-gold" /> Opere & Raccolte Fondi
        </button>
        <button
          onClick={() => { setActiveTab('transparency'); }}
          id="admin-tab-transparency"
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'transparency' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Receipt className="w-4 h-4 text-brand-gold" /> Trasparenza & Spese
        </button>
        <button
          onClick={() => { setActiveTab('legal'); }}
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'legal' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Shield className="w-4 h-4 text-brand-gold" /> Normativa & Privacy
        </button>
        <button
          onClick={() => { setActiveTab('sitemap'); }}
          id="admin-tab-sitemap"
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'sitemap' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Compass className="w-4 h-4 text-brand-gold" /> Sitemap & SEO
        </button>
        <button
          onClick={() => { setActiveTab('crm'); }}
          id="admin-tab-crm"
          className={`flex-1 min-w-[150px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'crm' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Mail className="w-4 h-4 text-brand-gold" /> CRM & Client Email
        </button>
        <button
          onClick={() => { setActiveTab('integrity'); }}
          id="admin-tab-integrity"
          className={`flex-1 min-w-[160px] py-4 px-4 text-center font-serif font-bold text-xs md:text-sm border-b-2 flex items-center justify-center gap-2 transition ${activeTab === 'integrity' ? 'border-[#0a1c3e] text-[#0a1c3e] bg-white font-black' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Integrità Database
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LATERALE CONTENUTO TAB (SINISTRA) */}
        <div className={`${(activeTab === 'mondial' || activeTab === 'legal' || activeTab === 'analytics' || activeTab === 'transparency' || activeTab === 'projects' || activeTab === 'sitemap' || activeTab === 'crm' || activeTab === 'integrity') ? 'lg:col-span-12 xl:col-span-12' : 'lg:col-span-12 xl:col-span-8'} p-6 md:p-8 space-y-6 border-r border-slate-100`}>
          
          {/* TAB 1: GESTIONE CITTADINI */}
          {activeTab === 'citizens' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:max-w-md">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cerca per cognome, codice, email o username..." 
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-brand-blue/10 text-sm focus:outline-none focus:ring-1 focus:ring-brand-gold bg-[#fbfbf9]"
                  />
                </div>

                <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
                  <span className="text-xs text-slate-400 hidden sm:inline">Stato pratica:</span>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-[#fbfbf9] px-3 py-2 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="all">Tutte le anagrafiche</option>
                    <option value="pending font-semibold">In Attesa di Firma</option>
                    <option value="approved text-emerald-600">Approvati (Cittadini)</option>
                    <option value="rejected text-rose-600">Respinti</option>
                  </select>
                </div>
              </div>

              {/* Elenco Tabella */}
              <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
                <table className="w-full text-left text-sm border-collapse min-w-[1050px]">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                      <th className="py-4 px-4 whitespace-nowrap min-w-[170px]">Cognome e Nome</th>
                      <th className="py-4 px-4 font-mono whitespace-nowrap min-w-[170px]">Codice Cittadino (16 cifre)</th>
                      <th className="py-4 px-4 text-center font-mono whitespace-nowrap min-w-[150px]">Saldo Mondial (Ɱ)</th>
                      <th className="py-4 px-4 whitespace-nowrap min-w-[200px]">Recapiti</th>
                      <th className="py-4 px-4 whitespace-nowrap min-w-[180px]">Ruoli / Incarichi</th>
                      <th className="py-4 px-4 text-center whitespace-nowrap min-w-[130px]">Stato</th>
                      <th className="py-4 px-4 text-right whitespace-nowrap min-w-[90px]">Dossier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {loading && citizens.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 px-5 text-center text-slate-400 text-xs">
                          <RotateCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-300" /> Caricamento in corso...
                        </td>
                      </tr>
                    ) : filteredCitizens.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 px-5 text-center text-slate-400 text-xs">
                          Nessun cittadino corrisponde ai criteri di ricerca
                        </td>
                      </tr>
                    ) : (
                      filteredCitizens.map(cit => {
                        const status = cit.status || 'pending';
                        const badgeClass = status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                           status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                                           'bg-amber-50 text-amber-700 border-amber-100';
                        const badgeText = status === 'approved' ? 'Cittadino' :
                                          status === 'rejected' ? 'Respinto' : 'Ricevuto / Da Firmare';

                        return (
                          <tr 
                            key={cit.id}
                            className={`hover:bg-slate-50/50 transition cursor-pointer ${selectedCitizen && selectedCitizen.id === cit.id ? 'bg-amber-500/5' : ''}`}
                            onClick={() => setSelectedCitizen(cit)}
                          >
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-slate-900 whitespace-nowrap">{cit.surname} {cit.firstName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">ID: #{cit.id}</div>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs font-bold text-brand-gold select-all whitespace-nowrap">
                              {cit.citizenCode || 'DA ASSEGNARE'}
                            </td>
                            <td className="py-3.5 px-4 text-center font-mono">
                              <div className="inline-flex flex-col items-center">
                                {cit.hasMondialWallet && cit.mondialBalance !== undefined && cit.mondialBalance !== null ? (
                                  <span className="font-bold text-slate-900 tabular-nums text-xs">
                                    {Number(cit.mondialBalance).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-medium text-slate-400">
                                    Non attivato
                                  </span>
                                )}
                                {(cit.mondialReferralCount || 0) > 0 && (
                                  <span className="text-[9.5px] text-emerald-700 font-semibold mt-0.5 tabular-nums">
                                    {cit.mondialReferralCount} inviti validi
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-xs">
                              <div className="font-medium text-slate-800 break-all">{cit.email || 'Nessuna mail'}</div>
                              <div className="text-[10px] text-slate-400 whitespace-nowrap">{cit.phonePrefix || ''} {cit.phoneNumber || ''}</div>
                            </td>
                            <td className="py-3.5 px-4 text-xs space-y-1">
                              {cit.isAdmin && (
                                <div className="mb-1">
                                  <span className="inline-flex items-center gap-0.5 bg-brand-blue text-[#f7f5f0] text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                                    <Shield className="w-2.5 h-2.5" /> Admin
                                  </span>
                                </div>
                              )}
                              {cit.operationalRole ? (
                                <div className="space-y-1">
                                  {(() => {
                                    const assignedList = getCitizenAssignedRoles(cit.operationalRole);
                                    if (assignedList.length === 0) return !cit.isAdmin && <span className="text-slate-400 text-[10px]">-</span>;
                                    
                                    return assignedList.map((assigned: any, idx: number) => {
                                      let roleName = "";
                                      let areaTag = "";
                                      
                                      if (assigned.roleId) {
                                        const matched = customRoles.find(cr => cr.id === assigned.roleId);
                                        if (matched) {
                                          roleName = matched.name;
                                          const area = matched.geographic_area_id ? geographicAreas.find(a => a.id === matched.geographic_area_id) : null;
                                          if (area) {
                                            areaTag = area.name;
                                          }
                                        } else {
                                          roleName = `Incarico #${assigned.roleId}`;
                                        }
                                      } else if (assigned.legacyName) {
                                        roleName = assigned.legacyName;
                                      }
                                      
                                      if (!roleName) return null;
                                      
                                      return (
                                        <div key={idx} className="flex items-center gap-1 bg-[#c5a880]/10 text-[#8c7453] px-1.5 py-0.5 rounded text-[9.5px] font-bold border border-[#c5a880]/20 w-fit">
                                          <Briefcase className="w-2.5 h-2.5 text-[#c5a880]" />
                                          <span>{roleName}</span>
                                          {areaTag && (
                                            <span className="text-[7.5px] font-bold bg-[#0a1c3e]/5 text-[#0a1c3e] px-1 rounded uppercase">
                                              🌍 {areaTag}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    });
                                  })()}
                                </div>
                              ) : (
                                !cit.isAdmin && <span className="text-slate-400 text-[10px]">-</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className={`inline-block border rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide ${badgeClass}`}>
                                {badgeText}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-right font-semibold" onClick={(e) => e.stopPropagation()}>
                              <button 
                                onClick={() => setSelectedCitizen(cit)}
                                className="inline-flex items-center gap-1 text-xs text-brand-blue hover:text-brand-gold"
                              >
                                <Eye className="w-3.5 h-3.5" /> Esamina
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: DEMOCRAZIA DIGITALE & PROPOSTE REFERENDUM */}
          {activeTab === 'proposals' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div>
                  <h3 className="font-serif text-[#0a1c3e] text-lg font-bold">Referendum e Iniziative Popolari</h3>
                  <p className="text-xs text-slate-400">Pannello di convalida delle riforme e di programmazione dei calendari di voto popolare.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Filtro riforme:</span>
                  <select 
                    value={proposalStatusFilter}
                    onChange={(e) => setProposalStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-[#fbfbf9] px-3 py-2 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="all">Tutte le proposte</option>
                    <option value="pending">In Attesa di Convalida</option>
                    <option value="approved">Votazione Referendaria Attiva</option>
                    <option value="rejected">Rigettate con Atto Motivato</option>
                    <option value="passed">Approvate dal Popolo</option>
                    <option value="failed">Respinte dal Popolo</option>
                  </select>
                </div>
              </div>

              {/* Schedulatore automatico & Monitor Notifiche Referendum */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="font-serif text-[#0a1c3e] font-semibold text-sm flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#c5a880]" /> Schedulatore & Monitoraggio Notifiche Referendum
                    </h4>
                    <p className="text-xs text-slate-400 max-w-xl">
                      Il sistema esegue periodicamente controlli automatici sulle date dei referendum. Puoi forzare l'esecuzione immediata per inviare i <strong>promemoria email/push (3 giorni prima)</strong> e i <strong>rapporti di scrutinio finale completi</strong> ai cittadini.
                    </p>
                  </div>
                  <button
                    onClick={handleTriggerCron}
                    disabled={cronLoading}
                    className="inline-flex items-center gap-2 bg-[#0a1c3e] hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition duration-200 cursor-pointer shadow-sm whitespace-nowrap animate-pulse"
                  >
                    {cronLoading ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
                    Esegui Controllo Schedulatore
                  </button>
                </div>

                {cronMessage && (
                  <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 animate-fade-in ${
                    cronMessage.success ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-red-50 border-red-100 text-red-800'
                  }`}>
                    {cronMessage.success ? <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" /> : <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />}
                    <div>
                      <p className="font-medium">{cronMessage.success ? 'Esecuzione Schedulatore Riuscita!' : 'Errore Schedulatore'}</p>
                      <p className="mt-0.5 opacity-90">{cronMessage.text}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Registro delle Proposte */}
              {proposalsLoading ? (
                <div className="py-20 text-center space-y-3">
                  <RotateCw className="w-8 h-8 animate-spin mx-auto text-[#c5a880]" />
                  <p className="text-slate-400 text-xs">Ricerca proposte digitali della Costituzione...</p>
                </div>
              ) : proposalsError ? (
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center text-red-800 text-xs">
                  {proposalsError}
                </div>
              ) : (
                <div className="space-y-3">
                  {proposals.filter(p => {
                    const status = p.status || 'pending';
                    return proposalStatusFilter === 'all' || status === proposalStatusFilter;
                  }).length === 0 ? (
                    <div className="py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400 text-xs">
                      Nessuna proposta normativa presente in questo archivio federale.
                    </div>
                  ) : (
                    proposals.filter(p => {
                      const status = p.status || 'pending';
                      return proposalStatusFilter === 'all' || status === proposalStatusFilter;
                    }).map(prop => {
                      const status = prop.status || 'pending';
                      const badgeClass = status === 'approved' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                         status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                         status === 'passed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                         status === 'failed' ? 'bg-slate-100 text-slate-700 border-slate-200' :
                                         'bg-slate-50 text-[#0a1c3e] border-slate-200';
                      
                      const badgeText = status === 'pending' ? 'In Attesa Atto' :
                                        status === 'approved' ? 'Voto Attivo' :
                                        status === 'rejected' ? 'Rigettata' :
                                        status === 'passed' ? 'Approvata Referendum' : 'Respinta Referendum';

                      return (
                        <div 
                          key={prop.id}
                          onClick={() => setSelectedProposal(prop)}
                          className={`p-5 rounded-2xl border transition cursor-pointer flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white hover:shadow-md ${selectedProposal?.id === prop.id ? 'border-[#0a1c3e] ring-1 ring-[#0a1c3e] bg-[#0a1c3e]/5' : 'border-slate-100'}`}
                        >
                          <div className="space-y-1.5 max-w-xl">
                            <span className="text-[10px] font-mono text-brand-gold uppercase tracking-wider font-bold bg-amber-50 px-2 py-0.5 rounded">{prop.category || 'Generale'}</span>
                            <h4 className="font-bold text-slate-800 text-sm leading-tight">{prop.title}</h4>
                            <p className="text-xs text-slate-400">Presentata da: <span className="font-semibold text-[#0a1c3e]">{prop.proponent_name || 'Cittadino NWS'}</span> • Data: {prop.created_at ? new Date(prop.created_at).toLocaleDateString() : 'Oggi'}</p>
                          </div>
                          
                          <div className="flex items-center gap-3 self-stretch md:self-auto justify-between md:justify-end">
                            <span className={`border text-[10px] font-bold tracking-wide rounded-full px-2.5 py-0.5 ${badgeClass}`}>
                              {badgeText}
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400 hidden md:block" />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: GESTIONE INCARICHI & AREE GEOGRAFICHE */}
          {activeTab === 'roles' && (
            <div className="space-y-6 animate-fade-in text-xs">
              <div className="bg-[#0a1c3e]/5 p-4 rounded-2xl border border-[#0a1c3e]/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-[#0a1c3e] font-serif font-bold text-base flex items-center gap-1.5">
                    🗂️ Registro Nomine, Deleghe & Circoscrizioni
                  </h3>
                  <p className="text-slate-500 text-[10.5px] mt-0.5 font-medium">Configura aree geopolitiche multilaterali e associa incarichi operativi ad esse collegati.</p>
                </div>
                <div className="flex gap-2 font-bold select-none">
                  <button
                    onClick={() => {
                      setEditingArea({ name: '', countries: '' });
                      setIsAreaFormOpen(true);
                      setEditingRole(null);
                      setIsRoleFormOpen(false);
                    }}
                    className="bg-brand-blue hover:bg-[#071530] text-[#f7f5f0] px-3 py-2 rounded-xl flex items-center gap-1 transition text-[10px] uppercase tracking-wider"
                  >
                    <Plus className="w-3.5 h-3.5" /> Area
                  </button>
                  <button
                    onClick={() => {
                      setEditingRole({ name: '', description: '', geographic_area_id: '' });
                      setIsRoleFormOpen(true);
                      setEditingArea(null);
                      setIsAreaFormOpen(false);
                    }}
                    className="bg-[#c5a880] hover:bg-[#b0936b] text-white px-3 py-2 rounded-xl flex items-center gap-1 transition text-[10px] uppercase tracking-wider"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ruolo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* COLONNA AREE */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <span className="font-serif font-bold text-sm text-[#0a1c3e] flex items-center gap-1.5">
                      🗺️ Aree Geografiche Operative ({geographicAreas.length})
                    </span>
                  </div>

                  {geographicAreas.length === 0 ? (
                    <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-semibold bg-slate-50/50">
                      Nessuna area configurata. Clicca "+ Area" per creare la prima circoscrizione geopolitica.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                      {geographicAreas.map(area => {
                        const associatedCount = customRoles.filter(r => r.geographic_area_id === area.id).length;
                        return (
                          <div key={area.id} className="p-3.5 rounded-xl border border-slate-150 bg-white hover:shadow-sm space-y-1.5 transition">
                            <div className="flex justify-between items-start gap-2">
                              <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">{area.name}</span>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => {
                                    setEditingArea({ id: area.id, name: area.name, countries: area.countries });
                                    setIsAreaFormOpen(true);
                                    setEditingRole(null);
                                    setIsRoleFormOpen(false);
                                  }}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-[#0a1c3e] transition"
                                  title="Modifica Area"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteArea(area.id)}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-rose-600 transition"
                                  title="Rimuovi Area"
                                >
                                  <Trash className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <div className="text-[10px] text-slate-500 font-medium">
                              <span className="font-bold text-slate-600">Stati/Territori:</span> {area.countries}
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              Incarichi legati a questo territorio: <span className="font-bold text-brand-gold">{associatedCount}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* COLONNA RUOLI */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <span className="font-serif font-bold text-sm text-[#0a1c3e] flex items-center gap-1.5">
                      🎖️ Registro degli Incarichi Operativi ({customRoles.length})
                    </span>
                  </div>

                  {rolesLoading ? (
                    <div className="p-6 text-center text-slate-400 font-semibold">Caricamento incarichi...</div>
                  ) : customRoles.length === 0 ? (
                    <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-semibold bg-slate-50/50">
                      Nessun ruolo configurato. Clicca "+ Ruolo" per inserire un nuovo incarico.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                      {customRoles.map(role => {
                        const area = geographicAreas.find(a => a.id === role.geographic_area_id);
                        return (
                          <div key={role.id} className="p-3.5 rounded-xl border border-slate-150 bg-white hover:shadow-sm space-y-1.5 transition">
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <span className="font-bold text-slate-800 text-xs">{role.name}</span>
                                {area && (
                                  <span className="ml-1.5 bg-[#c5a880]/15 text-[#8c7453] px-1.5 py-0.5 rounded text-[8px] font-semibold uppercase tracking-wide">
                                    🌍 {area.name}
                                  </span>
                                )}
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditingRole({
                                      id: role.id,
                                      name: role.name,
                                      description: role.description || '',
                                      geographic_area_id: role.geographic_area_id ? String(role.geographic_area_id) : ''
                                    });
                                    setIsRoleFormOpen(true);
                                    setEditingArea(null);
                                    setIsAreaFormOpen(false);
                                  }}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-[#0a1c3e] transition"
                                  title="Modifica Ruolo"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteRole(role.id)}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-rose-600 transition"
                                  title="Rimuovi Ruolo"
                                >
                                  <Trash className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            {role.description && (
                              <p className="text-[10px] text-slate-500 leading-normal">{role.description}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: COMPOSER BROADCAST */}
          {activeTab === 'broadcasts' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] uppercase font-mono bg-brand-gold/15 text-brand-gold px-2.5 py-1 rounded-full font-bold">Distribuzione Informazioni</span>
                <h2 className="text-2xl font-serif font-black text-[#0a1c3e] mt-2">Nuova Comunicazione Broadcast</h2>
                <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                  Redigi e distribuisci comunicati ufficiali dell'amministrazione. I messaggi verranno archiviati, notificati via email e inoltrati come notifica push istantanea a tutti i cittadini del target prescelto.
                </p>
              </div>

              <form onSubmit={handleSendBroadcast} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block text-[10px] uppercase tracking-wide">Oggetto del Messaggio (Oggetto)</label>
                  <input
                    type="text"
                    required
                    value={newBroadcastTitle}
                    onChange={(e) => setNewBroadcastTitle(e.target.value)}
                    placeholder="es. Convocazione Assemblea Costituente o Aggiornamento Protocollo Firma"
                    className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white shadow-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block text-[10px] uppercase tracking-wide">Cittadini Destinatari (Target Audience)</label>
                  <select
                    value={newBroadcastTarget}
                    onChange={(e: any) => setNewBroadcastTarget(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white shadow-sm cursor-pointer"
                  >
                    <option value="all">Tutti i cittadini registrati (Approvati + In Attesa)</option>
                    <option value="approved">Solo Cittadini Convalidati / Approvati</option>
                    <option value="pending">Solo Cittadini con Pratica in Sospeso / In Attesa</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block text-[10px] uppercase tracking-wide">Testo del Messaggio</label>
                  <textarea
                    rows={8}
                    required
                    value={newBroadcastContent}
                    onChange={(e) => setNewBroadcastContent(e.target.value)}
                    placeholder="Scrivi qui il comunicato ufficiale da distribuire ai cittadini del New World State..."
                    className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white shadow-sm"
                  />
                </div>

                <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 flex flex-col space-y-2">
                  <span className="text-[9px] uppercase font-mono text-slate-400 font-bold">Canali di Distribuzione Attivi</span>
                  <div className="flex gap-4 text-xs font-semibold text-slate-600">
                    <span className="flex items-center gap-1.5 text-emerald-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      📧 Notifica Email SMTP
                    </span>
                    <span className="flex items-center gap-1.5 text-[#0a1c3e]">
                      <span className="w-2 h-2 rounded-full bg-[#0a1c3e] animate-pulse"></span>
                      📱 Browser Push API (PWA)
                    </span>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="bg-[#0a1c3e] hover:bg-[#071530] text-white py-3 px-6 rounded-xl font-bold text-xs tracking-wide transition shadow-md active:scale-95 border-b-2 border-[#c5a880] disabled:opacity-50 cursor-pointer flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4 text-brand-gold" />
                    {actionLoading ? 'Invio in corso...' : 'Invia Comunicato Broadcast'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: GESTIONE BRANDING (LOGO & FAVICON) */}
          {activeTab === 'branding' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-serif font-bold text-slate-900">Personalizzazione Identità Visiva</h3>
                  <p className="text-slate-500 text-xs font-semibold">
                    Modifica i file d'immagine istituzionali per aggiornare in tempo reale il logo del portale, la favicon classica e le icone progressive per dispositivi mobili.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* CARD 1: LOGO ISTITUZIONALE */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                    <div className="p-2 rounded-xl bg-brand-gold/10 text-brand-gold">
                      <Image className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-serif font-bold text-slate-800 text-sm">Logo Ufficiale dello Stato</h4>
                      <p className="text-[10px] text-slate-400">Risoluzione ideale: JPG (es. 512x512px o 1024x1024px) • Destinazione: <code className="text-brand-blue font-mono bg-slate-100 px-1 py-0.5 rounded">documents/branding_logo/fronte.jpg</code></p>
                    </div>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-slate-300 rounded-xl p-4 transition bg-slate-50/50 relative group">
                      {logoPreview ? (
                        <div className="relative">
                          <img src={logoPreview} alt="Logo Preview" className="h-28 w-auto object-contain rounded shadow-sm bg-white" />
                          <button 
                            type="button" 
                            onClick={() => { setLogoFile(null); setLogoPreview(null); }}
                            className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shadow hover:bg-red-600 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center gap-2 cursor-pointer w-full py-4">
                          <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-[#0a1c3e] transition" />
                          <span className="text-slate-600 font-semibold text-[11px]">Trascina o clicca per caricare JPG</span>
                          <span className="text-[9px] text-slate-400">File supportati: .jpg, .jpeg</span>
                          <input 
                            type="file" 
                            accept="image/jpeg, image/jpg" 
                            className="hidden" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setLogoFile(file);
                                setLogoPreview(URL.createObjectURL(file));
                              }
                            }} 
                          />
                        </label>
                      )}
                    </div>

                    {logoFile && (
                      <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg text-[10px]">
                        <span className="font-semibold text-slate-600 truncate max-w-[200px]">{logoFile.name}</span>
                        <span className="text-slate-400 font-mono">({(logoFile.size / 1024).toFixed(1)} KB)</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!logoFile || !!brandingLoading['logo']}
                      onClick={() => logoFile && handleUploadBranding('logo', logoFile)}
                      className="w-full bg-[#0a1c3e] hover:bg-[#071530] text-white py-2.5 rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {brandingLoading['logo'] ? (
                        <>
                          <span className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></span>
                          Salvataggio...
                        </>
                      ) : (
                        'Applica Nuovo Logo'
                      )}
                    </button>
                  </div>
                </div>

                {/* CARD 2: FAVICON CLASSICA (.ICO) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                    <div className="p-2 rounded-xl bg-[#0a1c3e]/10 text-[#0a1c3e]">
                      <Image className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-serif font-bold text-slate-800 text-sm">Favicon Classica (ico)</h4>
                      <p className="text-[10px] text-slate-400">Risoluzione ideale: ICO (es. 32x32px o multi-size)</p>
                    </div>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-slate-300 rounded-xl p-4 transition bg-slate-50/50 relative group">
                      {faviconPreview ? (
                        <div className="relative flex flex-col items-center justify-center p-4">
                          <div className="p-2 bg-slate-100 rounded border border-slate-200 shadow-sm flex items-center justify-center">
                            <span className="text-slate-400 text-[10px] font-mono font-bold">FAVICON.ICO</span>
                          </div>
                          <button 
                            type="button" 
                            onClick={() => { setFaviconFile(null); setFaviconPreview(null); }}
                            className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shadow hover:bg-red-600 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center gap-2 cursor-pointer w-full py-4">
                          <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-[#0a1c3e] transition" />
                          <span className="text-slate-600 font-semibold text-[11px]">Trascina o clicca per caricare ICO</span>
                          <span className="text-[9px] text-slate-400">File supportati: .ico, .icon</span>
                          <input 
                            type="file" 
                            accept=".ico" 
                            className="hidden" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setFaviconFile(file);
                                setFaviconPreview('selected');
                              }
                            }} 
                          />
                        </label>
                      )}
                    </div>

                    {faviconFile && (
                      <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg text-[10px]">
                        <span className="font-semibold text-slate-600 truncate max-w-[200px]">{faviconFile.name}</span>
                        <span className="text-slate-400 font-mono">({(faviconFile.size / 1024).toFixed(1)} KB)</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!faviconFile || !!brandingLoading['favicon']}
                      onClick={() => faviconFile && handleUploadBranding('favicon', faviconFile)}
                      className="w-full bg-[#0a1c3e] hover:bg-[#071530] text-white py-2.5 rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {brandingLoading['favicon'] ? (
                        <>
                          <span className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></span>
                          Salvataggio...
                        </>
                      ) : (
                        'Applica Favicon .ico'
                      )}
                    </button>
                  </div>
                </div>

                {/* CARD 3: ICONE WEB MODERNE / TOUCH (.PNG) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm hover:shadow-md transition md:col-span-2">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-700">
                      <Image className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-serif font-bold text-slate-800 text-sm">Icone Progressive & Apple Touch (png)</h4>
                      <p className="text-[10px] text-slate-400">Genera automaticamente le varianti 32x32, 16x16 e l'icona iOS touch. Risoluzione ideale: PNG quadrato (min 180x180px, consigliato 512x512px)</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-slate-300 rounded-xl p-4 transition bg-slate-50/50 relative group">
                      {faviconPngPreview ? (
                        <div className="relative">
                          <img src={faviconPngPreview} alt="PNG Preview" className="h-24 w-auto object-contain rounded shadow-sm bg-white" />
                          <button 
                            type="button" 
                            onClick={() => { setFaviconPngFile(null); setFaviconPngPreview(null); }}
                            className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shadow hover:bg-red-600 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center gap-2 cursor-pointer w-full py-4">
                          <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-emerald-700 transition" />
                          <span className="text-slate-600 font-semibold text-[11px]">Trascina o clicca per caricare PNG</span>
                          <span className="text-[9px] text-slate-400">File supportati: .png</span>
                          <input 
                            type="file" 
                            accept="image/png" 
                            className="hidden" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setFaviconPngFile(file);
                                setFaviconPngPreview(URL.createObjectURL(file));
                              }
                            }} 
                          />
                        </label>
                      )}
                    </div>

                    <div className="flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5 text-[11px] text-slate-500 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <p className="font-semibold text-slate-700">Questo caricamento aggiorna contemporaneamente:</p>
                        <ul className="list-disc pl-4 space-y-1 text-[10px]">
                          <li><span className="font-mono bg-white px-1 py-0.5 border border-slate-150 rounded">favicon-32x32.png</span> (Browser moderni)</li>
                          <li><span className="font-mono bg-white px-1 py-0.5 border border-slate-150 rounded">favicon-16x16.png</span> (Tab browser classici)</li>
                          <li><span className="font-mono bg-white px-1 py-0.5 border border-slate-150 rounded">apple-touch-icon.png</span> (Homescreen iOS/WebClip)</li>
                        </ul>
                      </div>

                      {faviconPngFile && (
                        <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg text-[10px]">
                          <span className="font-semibold text-slate-600 truncate max-w-[150px]">{faviconPngFile.name}</span>
                          <span className="text-slate-400 font-mono">({(faviconPngFile.size / 1024).toFixed(1)} KB)</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={!faviconPngFile || !!brandingLoading['favicon-png']}
                        onClick={() => faviconPngFile && handleUploadBranding('favicon-png', faviconPngFile)}
                        className="w-full bg-[#0a1c3e] hover:bg-[#071530] text-white py-2.5 rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        {brandingLoading['favicon-png'] ? (
                          <>
                            <span className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></span>
                            Generazione icone...
                          </>
                        ) : (
                          'Applica icone PNG moderne'
                        )}
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <AdminAnalyticsTab 
              adminPasswordValue={getAdminPassword()} 
              showAlert={showAlert} 
            />
          )}

          {activeTab === 'legal' && (
            <AdminLegalTab 
              adminPasswordValue={getAdminPassword()} 
              showAlert={showAlert} 
            />
          )}

          {activeTab === 'projects' && (
            <AdminProjectsTab />
          )}

          {activeTab === 'transparency' && (
            <AdminTransparencyTab />
          )}

          {activeTab === 'sitemap' && (
            <AdminSitemapTab 
              adminPasswordValue={getAdminPassword()} 
              showAlert={showAlert} 
            />
          )}

          {activeTab === 'mondial' && (
            <AdminMondialTab
              adminPassword={getAdminPassword()}
              onConfigUpdated={(cfg) => {
                setMondialInitialBalance(Number(cfg.initial_balance) || 10000);
                setMondialReferralTarget(Number(cfg.referral_target_count) || 50);
              }}
            />
          )}

          {activeTab === 'crm' && (
            <div className="space-y-4 animate-fade-in">
              <CrmEmailClient />
            </div>
          )}

          {activeTab === 'integrity' && (
            <AdminSystemIntegrityTab adminPassword={getAdminPassword()} />
          )}

        </div>

        {/* LATERALE DETTAGLIO / WORKSPACE (DESTRA) */}
        {activeTab !== 'mondial' && activeTab !== 'legal' && activeTab !== 'analytics' && activeTab !== 'transparency' && activeTab !== 'projects' && activeTab !== 'sitemap' && activeTab !== 'crm' && activeTab !== 'integrity' && (
          <div className="lg:col-span-12 xl:col-span-4 p-6 bg-slate-50/70 border-t xl:border-t-0 border-slate-100 flex flex-col justify-between min-h-[500px]">
          
          {/* RENDER DETTAGLIO CITTADINO */}
          {activeTab === 'citizens' && (
            selectedCitizen ? (
              <div className="space-y-6 animate-fade-in text-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] uppercase font-mono bg-brand-gold/15 text-brand-gold px-2 py-0.5 rounded-full font-bold">Dossier ID: #{selectedCitizen.id}</span>
                    <h3 className="text-xl font-serif text-slate-900 mt-2">{selectedCitizen.surname} {selectedCitizen.firstName}</h3>
                    <p className="text-xs text-slate-400">Username: <span className="font-mono bg-white px-1 py-0.5 border border-slate-100 rounded text-slate-600 font-semibold">{selectedCitizen.username}</span></p>
                  </div>
                  <button 
                    onClick={() => setSelectedCitizen(null)}
                    className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
                  >
                    Chiudi
                  </button>
                </div>

                {/* Portafoglio Mondial del Cittadino */}
                <div className="bg-gradient-to-br from-[#0a1c3e] to-[#071530] text-white rounded-2xl p-4 shadow-sm border border-amber-500/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-black flex items-center justify-center text-base shadow-xs">
                        Ɱ
                      </div>
                      <div>
                        <div className="text-[10px] text-amber-200/90 uppercase tracking-wider font-semibold">Circuito Solidale Mondial</div>
                        <div className="text-xl font-mono font-black text-amber-300 tabular-nums">
                          {selectedCitizen.hasMondialWallet && selectedCitizen.mondialBalance !== undefined && selectedCitizen.mondialBalance !== null
                            ? `${Number(selectedCitizen.mondialBalance).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ`
                            : 'Non attivato'}
                        </div>
                        <div className="text-[10px] text-slate-300 mt-0.5">
                          {selectedCitizen.hasMondialWallet
                            ? (selectedCitizen.mondialHasPin ? 'Portafoglio attivo con PIN' : 'Portafoglio attivo (PIN da impostare)')
                            : 'Si attiverà al primo accesso al Portafoglio Mondial'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-300">Inviti Riconosciuti</div>
                      <div className="text-xs font-mono font-bold text-emerald-400">
                        {selectedCitizen.mondialReferralCount || 0} / {mondialReferralTarget}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Info List */}
                <div className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4 shadow-sm">
                  <div className="flex items-start gap-2.5">
                    <User className="w-4 h-4 text-[#c5a880] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Classe di Cittadinanza</span>
                      <strong className="text-brand-blue font-semibold">{selectedCitizen.citizenship}</strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-[#c5a880] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Luogo / Data di Nascita</span>
                      <strong className="text-slate-600">{selectedCitizen.birthDate || 'N/A'} a {selectedCitizen.birthPlace} ({selectedCitizen.birthCountry})</strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-[#c5a880] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">E-mail istituzionale</span>
                      <strong className="text-slate-700 select-all font-mono text-[11px]">{selectedCitizen.email}</strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-[#c5a880] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Numero Registrato</span>
                      <strong className="text-slate-700">{selectedCitizen.phonePrefix || ''} {selectedCitizen.phoneNumber || 'N/D'}</strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#c5a880] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Indirizzo Certificato</span>
                      <strong className="text-slate-700 leading-tight block">
                        {(() => {
                          const parts = [];
                          if (selectedCitizen.residenceAddress?.trim()) parts.push(selectedCitizen.residenceAddress.trim());
                          if (selectedCitizen.residenceNumber?.trim()) parts.push(selectedCitizen.residenceNumber.trim());
                          const street = parts.join(', ');

                          const secondParts = [];
                          if (selectedCitizen.residenceZip?.trim()) secondParts.push(selectedCitizen.residenceZip.trim());
                          if (selectedCitizen.residenceCity?.trim()) secondParts.push(selectedCitizen.residenceCity.trim());
                          if (selectedCitizen.residenceCountry?.trim()) secondParts.push(`(${selectedCitizen.residenceCountry.trim()})`);
                          const cityZip = secondParts.join(' ');

                          if (street && cityZip) return `${street} - ${cityZip}`;
                          if (street) return street;
                          if (cityZip) return cityZip;
                          return 'N/D';
                        })()}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Globe className="w-4 h-4 text-[#c5a880] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Plus Code Posizione</span>
                      <strong className="font-mono text-cyan-700 block">{selectedCitizen.plusCode || 'N/D'}</strong>
                    </div>
                  </div>
                </div>

                {/* Document allegati */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Documenti e Identità Digitale (Aruba Server)</span>
                  
                  <div className={`grid ${selectedCitizen.status === 'approved' ? 'grid-cols-4' : 'grid-cols-3'} gap-2 text-center font-bold text-[#0a1c3e]`}>
                    <a 
                      href={selectedCitizen.arubaFrontUrl || '#'} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className={`border rounded-xl p-2.5 block transition ${selectedCitizen.arubaFrontUrl ? 'bg-white hover:border-brand-gold shadow-sm' : 'bg-slate-100 opacity-50 cursor-not-allowed'}`}
                    >
                      <div>Fronte</div>
                      <div className="text-[9px] text-[#c5a880] mt-1 flex items-center justify-center gap-0.5">Vedi <ExternalLink className="w-2.5 h-2.5" /></div>
                    </a>

                    <a 
                      href={selectedCitizen.arubaBackUrl || '#'} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className={`border rounded-xl p-2.5 block transition ${selectedCitizen.arubaBackUrl ? 'bg-white hover:border-brand-gold shadow-sm' : 'bg-slate-100 opacity-50 cursor-not-allowed'}`}
                    >
                      <div>Retro</div>
                      <div className="text-[9px] text-[#c5a880] mt-1 flex items-center justify-center gap-0.5">Vedi <ExternalLink className="w-2.5 h-2.5" /></div>
                    </a>

                    <a 
                      href={selectedCitizen.arubaPhotoUrl || '#'} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className={`border rounded-xl p-2.5 block transition ${selectedCitizen.arubaPhotoUrl ? 'bg-white hover:border-brand-gold shadow-sm' : 'bg-[#0a1c3e]/5 border-brand-gold/20'}`}
                    >
                      <div className="text-slate-800">Foto</div>
                      <div className="text-[9px] text-brand-gold mt-1 flex items-center justify-center gap-0.5">Vedi <ExternalLink className="w-2.5 h-2.5" /></div>
                    </a>

                    {selectedCitizen.status === 'approved' && (
                      <button 
                        onClick={async () => {
                          if (downloadingPdf) return;
                          setDownloadingPdf(true);
                          try {
                            const res = await safeFetch(`/api/admin/citizen-card?id=${selectedCitizen.id}`, {
                              headers: {
                                'x-admin-password': getAdminPassword()
                              }
                            });
                            if (!res.ok) throw new Error(`Status ${res.status}`);
                            const blob = await res.blob();
                            const blobUrl = window.URL.createObjectURL(blob);
                            
                            const newTab = window.open(blobUrl, '_blank');
                            if (!newTab) {
                              const link = document.createElement('a');
                              link.href = blobUrl;
                              link.download = `Passaporto_NWS_${selectedCitizen.citizenCode || selectedCitizen.id}.pdf`;
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }
                          } catch (err: any) {
                            console.error('[PDF-DOWNLOAD-ERROR]:', err);
                            alert(`Errore download passaporto: ${err.message}`);
                          } finally {
                            setDownloadingPdf(false);
                          }
                        }}
                        disabled={downloadingPdf}
                        className="border rounded-xl p-2 text-center w-full bg-emerald-50 border-emerald-100 text-emerald-800 disabled:opacity-60 cursor-pointer outline-none"
                      >
                        <div className="font-bold flex items-center justify-center gap-1">
                          {downloadingPdf ? <RotateCw className="w-3 h-3 animate-spin" /> : <span>Passaporto</span>}
                        </div>
                        <div className="text-[9px] text-emerald-600 mt-1 flex items-center justify-center gap-0.5">PDF <ExternalLink className="w-2.5 h-2.5" /></div>
                      </button>
                    )}
                  </div>
                </div>

                {/* Validation panels */}
                <div className="border border-slate-150 rounded-2xl bg-white p-5 space-y-3 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest block border-b border-slate-100 pb-2">Azione di firma anagrafe</h4>
                  
                  {selectedCitizen.status === 'approved' ? (
                    <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl text-center font-bold text-[11px] border border-emerald-150 relative">
                      <div className="flex items-center justify-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-650" /> Domanda Firmata e Deliberata</div>
                      <div className="font-mono text-[10px] mt-1 tracking-wider font-bold">CODE: {selectedCitizen.citizenCode || 'N/A'}</div>
                    </div>
                  ) : selectedCitizen.status === 'rejected' ? (
                    <div className="bg-rose-50 text-rose-800 p-3.5 rounded-xl border border-rose-150 text-xs">
                      <div className="font-bold flex items-center gap-1"><XCircle className="w-4 h-4 text-rose-650" /> Domanda Respinta</div>
                      <p className="text-[11px] text-slate-500 italic mt-1.5">"Motivo: {selectedCitizen.rejectionReason}"</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 text-xs font-bold">
                      <button 
                        onClick={() => handleApprove(selectedCitizen.id)}
                        disabled={actionLoading}
                        className="bg-emerald-600 hover:bg-emerald-700 text-[#f7f5f0] rounded-xl py-2.5 transition active:scale-95 disabled:opacity-50"
                      >
                        Approva & Firma
                      </button>
                      <button 
                        onClick={() => {
                          setRejectionReason(selectedCitizen.rejectionReason || '');
                          setRejectionModalOpen(true);
                        }}
                        disabled={actionLoading}
                        className="bg-rose-500 hover:bg-rose-600 text-[#f7f5f0] rounded-xl py-2.5 transition active:scale-95 disabled:opacity-50"
                      >
                        Respingi
                      </button>
                    </div>
                  )}
                </div>

                {/* ENABLING ADMINS AND OPERATIONAL TASKS (ONLY FOR APPROVED CITIZENS) */}
                {selectedCitizen.status === 'approved' && (
                  <div className="border border-slate-150 rounded-2xl bg-white p-5 space-y-4 shadow-sm text-xs">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 pb-2 border-b border-[#0a1c3e]/10">
                      <Briefcase className="w-4 h-4 text-brand-gold" /> Nomine & Co-Amministrazione
                    </h4>

                    {/* Promozione Co-Amministratore */}
                    <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <span className="font-bold text-slate-800 block text-[11px]">Ruolo Amministrativo</span>
                          <span className="text-[9px] text-slate-400 block leading-tight">Consente la gestione di anagrafiche e referendum</span>
                        </div>
                        <button
                          onClick={() => handleToggleAdmin(selectedCitizen.id, !!selectedCitizen.isAdmin)}
                          disabled={actionLoading}
                          className={`px-3 py-1.5 rounded-lg font-bold text-[9px] uppercase tracking-wider transition ${selectedCitizen.isAdmin ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'bg-brand-blue text-[#f7f5f0] hover:bg-[#071530]'}`}
                        >
                          {selectedCitizen.isAdmin ? 'Ottieni Revoca' : 'Abilita'}
                        </button>
                      </div>
                      <div className="pt-2 text-[10px] font-semibold flex items-center gap-1">
                        Stato di Amministrazione: {selectedCitizen.isAdmin ? (
                          <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 flex items-center gap-0.5 font-bold">
                            <Shield className="w-3 h-3 text-emerald-600" /> Abilitato (Amministratore)
                          </span>
                        ) : (
                          <span className="text-slate-500 font-normal">Cittadino Ordinario</span>
                        )}
                      </div>
                    </div>

                    {/* Assegnazione Incarichi Operativi Multipli */}
                    <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <div>
                        <label className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">Incarichi Governativi Assegnati</label>
                        <span className="text-[9px] text-slate-400 block leading-tight">Puoi attribuire più incarichi contemporaneamente. Vengono salvati istantaneamente sui passaporti digitali.</span>
                      </div>
                      
                      {customRoles.length === 0 ? (
                        <p className="text-[10px] text-slate-400 font-medium">Nessun incarico registrato nel sistema federale. Accedi al tab "Ruoli & Aree Geografiche" per configurarne.</p>
                      ) : (
                        <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
                          {customRoles.map(role => {
                            const parsedAssigned = getCitizenAssignedRoles(selectedCitizen?.operationalRole);
                            const isAssigned = parsedAssigned.some((r: any) => r.roleId === role.id || r.legacyName === role.name);
                            const roleArea = geographicAreas.find(a => a.id === role.geographic_area_id);
                            
                            return (
                              <label 
                                key={role.id} 
                                className={`flex items-start gap-2.5 p-2 rounded-lg border text-[10px] cursor-pointer transition select-none ${
                                  isAssigned 
                                    ? 'bg-[#0a1c3e]/5 border-[#0a1c3e]/30 text-[#0a1c3e]' 
                                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-600'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isAssigned}
                                  disabled={actionLoading}
                                  onChange={() => handleToggleCitizenRole(selectedCitizen.id, role.id, parsedAssigned)}
                                  className="mt-0.5 rounded border-slate-300 text-[#0a1c3e] focus:ring-[#0a1c3e] cursor-pointer"
                                />
                                <div className="flex-1 leading-tight">
                                  <div className="font-bold flex items-center flex-wrap gap-1">
                                    <span>{role.name}</span>
                                    {roleArea && (
                                      <span className="bg-[#c5a880]/15 text-[#8c7453] px-1 py-0.2 rounded text-[8px] font-semibold tracking-wide">
                                        🌍 {roleArea.name}
                                      </span>
                                    )}
                                  </div>
                                  {role.description && (
                                    <p className="text-[9px] text-slate-400 mt-0.5 min-w-0 break-words">{role.description}</p>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                      
                      {/* Visualizzazione Legacy o non catalogati */}
                      {(() => {
                        const parsedAssigned = getCitizenAssignedRoles(selectedCitizen?.operationalRole);
                        const legacyUnmapped = parsedAssigned.filter((r: any) => 
                          r.legacyName && !customRoles.some(cr => cr.name === r.legacyName)
                        );
                        if (legacyUnmapped.length > 0) {
                          return (
                            <div className="pt-2 border-t border-slate-200/60">
                              <p className="text-[8px] uppercase tracking-wider font-bold text-amber-600">Incarichi Legacy rilevati:</p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {legacyUnmapped.map((r: any, idx: number) => (
                                  <span key={idx} className="bg-amber-50 text-amber-800 border border-amber-200/60 px-1.5 py-0.5 rounded text-[8px] font-bold">
                                    {r.legacyName}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center items-center text-center p-10 text-slate-400">
                <Users className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-sm font-semibold">Nessun dossier anagrafico esaminato</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">Seleziona un cittadino o candidato dalla tabella anagrafica per esaminare i dettagli completi, i documenti caricati su Aruba e procedere con la validazione d'ingresso.</p>
              </div>
            )
          )}

          {/* RENDER DETTAGLIO PROPOSTA REFERENDUM */}
          {activeTab === 'proposals' && (
            selectedProposal ? (
              <div className="space-y-6 animate-fade-in text-xs">
                {/* Intestazione */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="text-[9px] uppercase font-mono bg-brand-gold/15 text-brand-gold px-2 py-0.5 rounded-full font-bold">Proposta Legge #{selectedProposal.id}</span>
                    <button 
                      onClick={() => setSelectedProposal(null)}
                      className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
                    >
                      Chiudi
                    </button>
                  </div>
                  <h3 className="text-lg font-serif font-bold text-slate-900 leading-snug">{selectedProposal.title}</h3>
                  <p className="text-[11px] text-slate-400 font-mono">Richiedente: <strong className="text-slate-700">{selectedProposal.proponent_name || 'Cittadino Anonimo'}</strong></p>
                </div>

                {/* Testo Proposta */}
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Descrizione Proposta</h4>
                  <p className="text-slate-650 leading-relaxed font-semibold">{selectedProposal.description || 'Nessuna descrizione'}</p>
                  
                  <hr className="border-t border-slate-100 my-3" />
                  
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Testo Normativo Dettagliato</h4>
                  <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 text-slate-700 font-mono break-words leading-relaxed whitespace-pre-wrap max-h-[180px] overflow-y-auto text-[11px]">
                    {selectedProposal.content}
                  </div>
                </div>

                {/* Votazioni ed Esiti */}
                {selectedProposal.status !== 'pending' && selectedProposal.status !== 'rejected' && (
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center justify-between">
                      <span>Quorum e Voti</span>
                      <span className="font-mono text-brand-blue font-bold">Totale: {Number(selectedProposal.yes_votes || 0) + Number(selectedProposal.no_votes || 0)} voti</span>
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-center font-serif text-[#0a1c3e]">
                      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                        <span className="text-[10px] uppercase font-bold text-emerald-650 font-sans block">SÌ (Favorevoli)</span>
                        <strong className="text-2xl text-emerald-700 block mt-1">{selectedProposal.yes_votes || 0}</strong>
                      </div>
                      <div className="bg-rose-50 border border-rose-100 rounded-xl p-3">
                        <span className="text-[10px] uppercase font-bold text-rose-650 font-sans block">NO (Contrari)</span>
                        <strong className="text-2xl text-rose-700 block mt-1">{selectedProposal.no_votes || 0}</strong>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1 font-mono text-[10px]">
                      <div className="flex justify-between"><span>Inizio Voto:</span> <strong className="text-slate-700">{selectedProposal.voting_starts_at ? new Date(selectedProposal.voting_starts_at).toLocaleString('it-IT') : 'N/A'}</strong></div>
                      <div className="flex justify-between"><span>Chiusura Voto:</span> <strong className="text-slate-700">{selectedProposal.voting_ends_at ? new Date(selectedProposal.voting_ends_at).toLocaleString('it-IT') : 'N/A'}</strong></div>
                    </div>
                  </div>
                )}

                {/* Azioni Amministrative Proposta */}
                <div className="border border-slate-150 rounded-2xl bg-white p-5 space-y-3.5 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest block border-b border-slate-100 pb-2">Revisione Referendaria</h4>

                  {selectedProposal.status === 'pending' ? (
                    <div className="space-y-2.5">
                      <button 
                        onClick={() => openScheduleModal(selectedProposal)}
                        disabled={actionLoading}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-2.5 font-bold transition flex items-center justify-center gap-1.5 focus:outline-none active:scale-95 text-xs shadow-md border-b-2 border-emerald-800 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" /> Convalida e Programma Votazione
                      </button>
                      
                      <button 
                        onClick={() => openProposalRejectionModal(selectedProposal.id)}
                        disabled={actionLoading}
                        className="w-full bg-rose-500 hover:bg-rose-650 text-white rounded-xl py-2.5 font-bold transition flex items-center justify-center gap-1.5 focus:outline-none active:scale-95 text-xs cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" /> Respingi Proposta Normativa
                      </button>
                    </div>
                  ) : selectedProposal.status === 'rejected' ? (
                    <div className="bg-rose-50 text-rose-800 p-4 rounded-xl border border-rose-100 text-xs font-semibold space-y-1">
                      <div className="font-bold uppercase tracking-wider text-rose-950">Proposta Rigettata dall'Amministrazione</div>
                      <p className="text-[11px] text-slate-500 italic">"Motivo: {selectedProposal.rejection_reason}"</p>
                    </div>
                  ) : (
                    <div className="bg-emerald-50 text-emerald-800 p-4 rounded-xl border border-emerald-100 font-semibold text-xs text-center">
                      Stato del Referendum: <strong className="uppercase block text-sm mt-1">{selectedProposal.status}</strong>
                    </div>
                  )}

                  {/* Possibilità di rimozione definitiva */}
                  <button
                    onClick={() => handleProposalDelete(selectedProposal.id)}
                    disabled={actionLoading}
                    className="w-full flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 hover:text-rose-600 text-slate-400 py-2.5 rounded-xl text-xs font-semibold transition mt-2 cursor-pointer border border-slate-100"
                  >
                    <Trash className="w-4 h-4" /> Elimina Permanentemente Proposta
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center items-center text-center p-10 text-slate-400">
                <FileText className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-sm font-semibold">Nessuna proposta esaminata</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">Seleziona una legge o iniziativa cittadina dal registro per aprirne i dettagli e valutarne la pubblicazione referendaria istituzionale.</p>
              </div>
            )
          )}

          {/* TAB 3: RENDER DETTAGLIO ED EDITIONS INCARICHI / AREE */}
          {activeTab === 'roles' && (
            isAreaFormOpen && editingArea ? (
              <div className="space-y-6 animate-fade-in text-xs flex flex-col justify-between h-full">
                <div className="space-y-6">
                  <div>
                    <span className="text-[9px] uppercase font-mono bg-[#c5a880]/15 text-[#8c7453] px-2 py-0.5 rounded-full font-bold">Territori Geopolitici</span>
                    <h3 className="text-lg font-serif text-slate-900 mt-2">{editingArea.id ? 'Modifica Area Geografica' : 'Nuova Area Geografica'}</h3>
                    <p className="text-slate-400 text-[10px]">Crea o aggiorna circoscrizioni territoriali composte da uno o più stati per deleghe diplomatiche.</p>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block text-[10px] uppercase">Nome dell'Area Geografica</label>
                      <input
                        type="text"
                        value={editingArea.name}
                        onChange={(e) => setEditingArea({ ...editingArea, name: e.target.value })}
                        placeholder="es. Europa, Italia e Francia, India"
                        className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block text-[10px] uppercase">Stati del Globo Compresi (Costituita da uno o più stati)</label>
                      <textarea
                        rows={5}
                        value={editingArea.countries}
                        onChange={(e) => setEditingArea({ ...editingArea, countries: e.target.value })}
                        placeholder="es. Italia, Francia (oppure 'Tutto il globo' o 'Europa')"
                        className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 text-xs font-bold justify-end pt-4 border-t border-slate-100 mt-6">
                  <button
                    onClick={() => {
                      setIsAreaFormOpen(false);
                      setEditingArea(null);
                    }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Annulla
                  </button>
                  <button
                    onClick={handleSaveArea}
                    disabled={actionLoading}
                    className="bg-[#0a1c3e] hover:bg-[#071530] text-[#f7f5f0] px-5 py-2.5 rounded-xl transition disabled:opacity-50 cursor-pointer text-xs flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" /> {editingArea.id ? 'Salva Modifiche' : 'Crea Area'}
                  </button>
                </div>
              </div>
            ) : isRoleFormOpen && editingRole ? (
              <div className="space-y-6 animate-fade-in text-xs flex flex-col justify-between h-full">
                <div className="space-y-6">
                  <div>
                    <span className="text-[9px] uppercase font-mono bg-[#c5a880]/15 text-[#8c7453] px-2 py-0.5 rounded-full font-bold">Delega Operativa</span>
                    <h3 className="text-lg font-serif text-slate-900 mt-2">{editingRole.id ? 'Modifica Incarico' : 'Nuovo Incarico Operativo'}</h3>
                    <p className="text-slate-400 text-[10px]">Crea o aggiorna cariche e attribuzioni legandole ad una specifica circoscrizione geopolitica.</p>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block text-[10px] uppercase">Nome Incarico Governativo</label>
                      <input
                        type="text"
                        value={editingRole.name}
                        onChange={(e) => setEditingRole({ ...editingRole, name: e.target.value })}
                        placeholder="es. Ambasciatore Digitale, Ufficiale di Pace"
                        className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block text-[10px] uppercase">Descrizione Funzioni</label>
                      <textarea
                        rows={4}
                        value={editingRole.description}
                        onChange={(e) => setEditingRole({ ...editingRole, description: e.target.value })}
                        placeholder="Fornisci una descrizione dettagliata delle attribuzioni e dei poteri conferiti per questo incarico operante..."
                        className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white opacity-95"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block text-[10px] uppercase">Area Geografica per questo Ruolo</label>
                      <select
                        value={editingRole.geographic_area_id}
                        onChange={(e) => setEditingRole({ ...editingRole, geographic_area_id: e.target.value })}
                        className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-[#0a1c3e] text-slate-800 bg-white cursor-pointer"
                      >
                        <option value="">-- Nessun vincolo territoriale (Globale) --</option>
                        {geographicAreas.map(area => (
                          <option key={area.id} value={area.id}>{area.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 text-xs font-bold justify-end pt-4 border-t border-slate-100 mt-6">
                  <button
                    onClick={() => {
                      setIsRoleFormOpen(false);
                      setEditingRole(null);
                    }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Annulla
                  </button>
                  <button
                    onClick={handleSaveRole}
                    disabled={actionLoading}
                    className="bg-brand-blue hover:bg-[#071530] text-[#f7f5f0] px-5 py-2.5 rounded-xl transition disabled:opacity-50 cursor-pointer text-xs flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" /> {editingRole.id ? 'Salva Incarico' : 'Crea Incarico'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center items-center text-center p-10 text-slate-400 h-full min-h-[400px]">
                <Globe className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-sm font-semibold">Pannello Deleghe & Territori</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs leading-normal">
                  Seleziona un'area geografica o un incarico per aprirne il dossier istituzionale in modifica, oppure utilizza i pulsanti di creazione in alto per inserire nuove cariche governative federate.
                </p>
              </div>
            )
          )}

          {/* TAB: CANDIDATURE CRONISTI LOCALI */}
          {activeTab === 'candidacies' && (
            <div className="space-y-6 animate-fade-in text-xs">
              <div>
                <span className="text-[9px] uppercase font-mono bg-brand-gold/15 text-brand-gold px-2 py-0.5 rounded-full font-bold">
                  Dossier Incarico Operativo
                </span>
                <h3 className="text-lg font-serif text-slate-900 mt-2">
                  Candidature per Incarico di "Cronista Locale" ({roleApplications.length})
                </h3>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Valutazione e approvazione dei membri candidati ad assumere l'incarico operativo di cronista neutrale per la fornitura di testo, foto e video dalle aree locali.
                </p>
              </div>

              {roleAppsLoading ? (
                <div className="flex justify-center py-10">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#0a1c3e]"></div>
                </div>
              ) : roleApplications.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-12 text-slate-400 bg-white border border-dashed border-slate-200 rounded-2xl p-6">
                  <Briefcase className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="font-semibold text-xs text-slate-600">Nessuna Candidatura Inviata</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 max-w-[240px]">
                    Le candidature inviate dai membri per l'incarico di Cronista Locale appariranno qui per l'approvazione degli amministratori.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {roleApplications.map((app) => {
                    const isPending = app.status === 'pending';
                    const isApproved = app.status === 'approved';
                    const isRejected = app.status === 'rejected';

                    return (
                      <div
                        key={app.id}
                        className={`p-5 rounded-2xl border transition-all space-y-4 ${
                          isPending
                            ? 'bg-amber-50/40 border-amber-200'
                            : isApproved
                            ? 'bg-emerald-50/40 border-emerald-200'
                            : 'bg-rose-50/40 border-rose-200'
                        }`}
                      >
                        {/* Header Candidatura */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-serif font-bold text-sm text-[#0a1c3e]">
                                {app.citizen_name || 'Candidato'}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                ({app.citizen_code || app.email || `ID #${app.citizen_id}`})
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500">
                              Area di Copertura Locale: <strong className="text-slate-800">{app.local_coverage_area || 'Generica / Non specificata'}</strong>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {isPending && (
                              <span className="bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-1 rounded-full font-bold text-[10px] uppercase flex items-center gap-1">
                                <Clock className="w-3 h-3" /> In Attesa di Valutazione
                              </span>
                            )}
                            {isApproved && (
                              <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-full font-bold text-[10px] uppercase flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Approvato
                              </span>
                            )}
                            {isRejected && (
                              <span className="bg-rose-100 text-rose-800 border border-rose-300 px-2.5 py-1 rounded-full font-bold text-[10px] uppercase flex items-center gap-1">
                                <XCircle className="w-3 h-3" /> Respinto
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Contenuto Candidatura */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          {/* Credenziali Professionali */}
                          <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                            <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                              Credenziali Professionali
                            </span>
                            <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                              {app.professional_credentials || 'Nessuna credenziale specificata'}
                            </p>
                          </div>

                          {/* Motivazione Incarico */}
                          <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                            <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                              Motivazione Ruolo
                            </span>
                            <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                              {app.motivation || 'Nessuna motivazione specificata'}
                            </p>
                          </div>

                          {/* Curriculum & Lavori */}
                          <div className="bg-white p-3.5 rounded-xl border border-slate-200 md:col-span-2 space-y-2">
                            <span className="text-[10px] font-bold uppercase text-slate-500 block">
                              Curriculum Professionale & Esperienza
                            </span>
                            <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                              {app.curriculum_summary || 'Nessun estratto allegato'}
                            </p>

                            {/* Referenze */}
                            {app.references_list && (
                              <div className="pt-2 border-t border-slate-100">
                                <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                  Referenze Online e Cartacee dei lavori svolti:
                                </span>
                                <div className="p-2.5 bg-slate-50 rounded-lg text-slate-700 font-mono text-[11px] whitespace-pre-wrap">
                                  {app.references_list}
                                </div>
                              </div>
                            )}

                            {app.cv_attachment_name && (
                              <div className="pt-2 flex items-center gap-2 text-brand-blue font-semibold text-[11px]">
                                <FileText className="w-4 h-4 text-brand-gold" />
                                <span>File Allegato: {app.cv_attachment_name}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Azioni Amministratore */}
                        {isPending && (
                          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
                            <button
                              onClick={() => handleRejectCandidacy(app.id)}
                              disabled={actionLoading}
                              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
                            >
                              <XCircle className="w-4 h-4" /> Respingi Candidatura
                            </button>

                            <button
                              onClick={() => handleApproveCandidacy(app.id)}
                              disabled={actionLoading}
                              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-md"
                            >
                              <CheckCircle className="w-4 h-4" /> Approvato (Assegna Ruolo Operativo)
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {/* TAB 4: HISTORICAL BROADCASTS ARCHIVE */}
          {activeTab === 'broadcasts' && (
            <div className="space-y-6 animate-fade-in text-xs flex flex-col h-full justify-between">
              <div className="space-y-4">
                <div>
                  <span className="text-[9px] uppercase font-mono bg-brand-gold/15 text-brand-gold px-2 py-0.5 rounded-full font-bold">Archivio Storico Invii</span>
                  <h3 className="text-lg font-serif text-slate-900 mt-2">Comunicazioni Inviate ({broadcasts.length})</h3>
                  <p className="text-slate-400 text-[10px] leading-relaxed">Registro completo dei messaggi istituzionali trasmessi alla popolazione federale.</p>
                </div>

                {broadcastsLoading ? (
                  <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#0a1c3e]"></div>
                  </div>
                ) : broadcasts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center py-12 text-slate-400 bg-white border border-dashed border-slate-200 rounded-2xl p-6">
                    <Mail className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="font-semibold text-xs text-slate-600">Nessun Broadcast Rilevato</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 max-w-[200px]">I messaggi inviati appariranno qui come archivio permanente.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                    {broadcasts.map((broadcast) => {
                      const date = new Date(broadcast.sent_at).toLocaleString('it-IT', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      });

                      const getTargetLabel = (t: string) => {
                        if (t === 'approved') return 'Cittadini Approvati';
                        if (t === 'pending') return 'In Attesa';
                        return 'Tutti i Cittadini';
                      };

                      return (
                        <div key={broadcast.id} className="bg-white border border-slate-150 rounded-xl p-3.5 space-y-2.5 shadow-xs hover:border-slate-300 transition">
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold border border-slate-200">
                              ID #{broadcast.id}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono">{date}</span>
                          </div>

                          <div className="space-y-1">
                            <h4 className="font-serif font-bold text-slate-800 text-sm leading-tight">{broadcast.title}</h4>
                            <p className="text-slate-500 text-[11px] leading-relaxed whitespace-pre-wrap line-clamp-4">{broadcast.content}</p>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-500 font-semibold">
                            <span className="bg-brand-gold/10 text-brand-gold px-2 py-0.5 rounded font-bold">
                              {getTargetLabel(broadcast.target)}
                            </span>
                            <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                              📧 {broadcast.email_count} recapitate
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-150/60 flex items-center gap-2 text-slate-400 text-[10px] mt-auto">
                <Shield className="w-3.5 h-3.5 text-brand-gold" />
                <span>Consolle di Amministrazione Certificata</span>
              </div>
            </div>
          )}

          {/* TAB 5: SIDEBAR BRANDING PREVIEW */}
          {activeTab === 'branding' && (
            <div className="space-y-6 animate-fade-in text-xs flex flex-col h-full justify-between">
              <div className="space-y-6">
                <div>
                  <span className="text-[9px] uppercase font-mono bg-brand-gold/15 text-brand-gold px-2 py-0.5 rounded-full font-bold">Anteprima Live</span>
                  <h3 className="text-lg font-serif text-slate-900 mt-2">Simulatore Identità</h3>
                  <p className="text-slate-400 text-[10px] leading-relaxed">Verifica l'impatto visivo delle nuove risorse grafiche nei vari canali del sistema.</p>
                </div>

                {/* SIMULATORE SCHEDA BROWSER */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
                  <h4 className="font-bold text-slate-700 text-[10px] uppercase tracking-wider">1. Tab del Browser</h4>
                  <div className="bg-slate-100 rounded-lg p-2 border border-slate-200">
                    <div className="flex items-center gap-1 pb-1.5 border-b border-slate-200 mb-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-400"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-400"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-green-400"></div>
                    </div>
                    <div className="bg-white rounded px-2 py-1.5 flex items-center gap-2 shadow-xs border border-slate-150 max-w-[180px]">
                      <img 
                        src={branding['favicon-32x32'] || "/favicon-32x32.png"} 
                        onError={(e) => { (e.target as HTMLImageElement).src = branding.favicon || '/favicon.ico'; }}
                        alt="favicon" 
                        className="w-3.5 h-3.5 object-contain" 
                      />
                      <span className="font-sans font-semibold text-[9px] text-slate-700 truncate">New World State</span>
                    </div>
                  </div>
                </div>

                {/* SIMULATORE HEADER SITO */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
                  <h4 className="font-bold text-slate-700 text-[10px] uppercase tracking-wider">2. Barra di Navigazione (Header)</h4>
                  <div className="bg-brand-blue rounded-lg p-3 text-white border border-brand-gold/30 flex items-center gap-3">
                    <img 
                      src={branding.logo || "https://www.newworldstate.org/documents/branding_logo/fronte.jpg"} 
                      onError={(e) => { (e.target as HTMLImageElement).src = '/LOGO_NEW-WORLD-STATE.jpg'; }}
                      alt="Logo preview" 
                      className="h-7 w-auto object-contain rounded bg-white/10 p-0.5" 
                    />
                    <div className="leading-none">
                      <span className="font-serif text-xs text-brand-gold font-bold block">New World State</span>
                      <span className="text-[7px] uppercase tracking-widest text-brand-gold/70 mt-0.5 block">Official Portal</span>
                    </div>
                  </div>
                </div>

                {/* SIMULATORE ANTEPRIMA CONDIVISIONE SOCIAL (SEO) */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
                  <h4 className="font-bold text-slate-700 text-[10px] uppercase tracking-wider">3. Condivisione Social (Open Graph)</h4>
                  <div className="bg-slate-50 rounded-lg overflow-hidden border border-slate-200 text-[9px]">
                    <div className="h-24 bg-white flex items-center justify-center border-b border-slate-150 p-2 overflow-hidden">
                      <img 
                        src={branding.logo || "https://www.newworldstate.org/documents/branding_logo/fronte.jpg"} 
                        onError={(e) => { (e.target as HTMLImageElement).src = '/LOGO_NEW-WORLD-STATE.jpg'; }}
                        alt="Logo preview" 
                        className="max-h-full max-w-full object-contain rounded" 
                      />
                    </div>
                    <div className="p-2 space-y-1">
                      <span className="text-slate-400 font-semibold block font-mono">NEWWORLDSTATE.ORG</span>
                      <h5 className="font-bold text-slate-800 text-[10px] truncate">Portal of the New World State Authority</h5>
                      <p className="text-slate-500 line-clamp-2 leading-normal">Register as a citizen, participate in direct digital democracy and experience a decentralized state system.</p>
                    </div>
                  </div>
                </div>

              </div>

              <div className="mt-6 pt-4 border-t border-slate-150/60 flex items-center gap-2 text-slate-400 text-[10px] mt-auto">
                <Shield className="w-3.5 h-3.5 text-brand-gold" />
                <span>Simulatore Brand Federale</span>
              </div>
            </div>
          )}

          </div>
        )}
      </div>

      {/* MODAL 1: REJECT CITIZEN */}
      {rejectionModalOpen && (
        <div className="fixed inset-0 bg-[#0a1c3e]/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl p-6 border border-slate-100 flex flex-col space-y-4 animate-scale-up">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="text-rose-500">✕</span> Rigetto Pratica Anagrafica
            </h3>
            <p className="text-xs text-slate-500">Fornisci una motivazione chiara e specifica. Questa verrà recapitata formalmente via email al candidato per correggere gli atti anagrafici incongruenti.</p>
            
            <textarea 
              rows={4} 
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Esempio: Foto tessera sbiadita o Hash firma non corrispondente..."
              className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800 bg-slate-50 outline-none"
            />

            <div className="flex gap-3 text-xs font-bold justify-end pt-2">
              <button 
                onClick={() => setRejectionModalOpen(false)}
                className="bg-slate-150 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                Annulla
              </button>
              <button 
                onClick={submitRejection}
                disabled={actionLoading}
                className="bg-rose-500 hover:bg-rose-600 text-white px-5 py-2.5 rounded-xl transition disabled:opacity-50 cursor-pointer text-xs"
              >
                Invia e Respingi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: REFERENDUM SCHEDULER & VOTING PROGRAMMING */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 bg-[#0a1c3e]/65 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl p-6 border border-slate-100 flex flex-col space-y-4 animate-scale-up text-xs">
            <h3 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Clock className="w-5 h-5 text-[#c5a880]" /> Schedulatore Referendum
            </h3>
            <p className="text-xs text-slate-500">Convalida la proposta e programma l'intervallo temporale formale durante il quale i cittadini registrati esprimeranno il loro voto popolare.</p>

            {/* Inizio */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 block text-[11px] uppercase">Data e Ora di Apertura Votazione</label>
              <input 
                type="datetime-local" 
                value={votingStartsAt}
                onChange={(e) => setVotingStartsAt(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-semibold text-slate-700"
              />
            </div>

            {/* Fine */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 block text-[11px] uppercase">Data e Ora di Chiusura Votazione</label>
              <input 
                type="datetime-local" 
                value={votingEndsAt}
                onChange={(e) => setVotingEndsAt(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-semibold text-slate-700"
              />
              <p className="text-[10px] text-slate-400">Si consiglia una durata referendaria minima di 7 giorni per favorire la partecipazione democratica.</p>
            </div>

            <div className="flex gap-3 text-xs font-bold justify-end pt-4 border-t border-slate-100">
              <button 
                onClick={() => setScheduleModalOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                Annulla
              </button>
              <button 
                onClick={handleProposalApproveWithSchedule}
                disabled={actionLoading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer text-xs shadow-md border-b-2 border-emerald-800"
              >
                <CheckCircle className="w-4 h-4" /> Convalida e Pubblica Referendum
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: RIGETTO PROPOSTA STRUTTURATO */}
      {proposalRejectionModalOpen && (
        <div className="fixed inset-0 bg-[#0a1c3e]/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl p-6 border border-slate-105 flex flex-col space-y-4 animate-scale-up text-xs">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="text-rose-500">✕</span> Atto di Rigetto Legge
            </h3>
            <p className="text-xs text-slate-500 font-semibold">Crea un registro formale precisando la motivazione del rigetto della proposta normativa (es. non costituzionalità o duplicazione).</p>
            
            <textarea 
              rows={4} 
              value={proposalRejectionReason}
              onChange={(e) => setProposalRejectionReason(e.target.value)}
              placeholder="Inserire le motivazioni formali dell'amministrazione..."
              className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-rose-500 text-slate-800 bg-slate-50 outline-none"
            />

            <div className="flex gap-3 text-xs font-bold justify-end pt-2">
              <button 
                onClick={() => setProposalRejectionModalOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                Annulla
              </button>
              <button 
                onClick={handleProposalReject}
                disabled={actionLoading}
                className="bg-rose-650 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl transition disabled:opacity-50 cursor-pointer text-xs"
              >
                Registra Rigetto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Elegante Modal di Notifica / Conferma Personalizzato (Bypassa sandbox iframe e alert obsoleti) */}
      {dialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in" id="custom-system-dialog">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-100 shadow-2xl p-6 space-y-5 transform scale-100 transition-all">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${dialog.type === 'confirm' ? 'bg-[#0a1c3e]/10 text-[#0a1c3e]' : 'bg-brand-gold/10 text-[#c5a880]'}`}>
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-base font-serif font-bold text-[#0a1c3e] tracking-tight">{dialog.title}</h3>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">{dialog.message}</p>
            
            <div className="flex items-center justify-end gap-2 pt-2">
              {dialog.type === 'confirm' && (
                <button
                  onClick={dialog.onCancel}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
                >
                  Annulla
                </button>
              )}
              <button
                onClick={dialog.onConfirm}
                className="px-4 py-2 bg-[#0a1c3e] hover:bg-[#071530] text-[#f7f5f0] border-b-2 border-[#c5a880] rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
              >
                {dialog.type === 'confirm' ? 'Conferma' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
