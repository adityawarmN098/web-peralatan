import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Lock, 
  Mail, 
  User, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  ArrowLeft, 
  CheckCircle2, 
  UserPlus, 
  LogIn, 
  KeyRound, 
  ShieldCheck, 
  Key, 
  Clock, 
  Users 
} from 'lucide-react';
import { 
  apiAdminLogin, 
  apiRegisterAdmin, 
  apiForgotPassword, 
  DEFAULT_ADMIN_AUTH_KEY 
} from '../../services/spreadsheetApi';

export default function AdminLogin({ onLoginSuccess, onBackToUserPortal }) {
  // Mode: 'login' or 'register'
  const [authMode, setAuthMode] = useState('login');

  // Form State
  const [formData, setFormData] = useState({
    authKey: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showAuthKey, setShowAuthKey] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [feedbackAlert, setFeedbackAlert] = useState(null);

  // Brute Force Lockout State
  const [failedAttempts, setFailedAttempts] = useState(() => {
    return Number(localStorage.getItem('admin_failed_attempts') || 0);
  });
  const [lockoutTime, setLockoutTime] = useState(() => {
    const savedUntil = Number(localStorage.getItem('admin_lockout_until') || 0);
    const now = Date.now();
    return savedUntil > now ? Math.ceil((savedUntil - now) / 1000) : 0;
  });

  // Countdown timer for lockout
  useEffect(() => {
    if (lockoutTime <= 0) return;
    const timer = setInterval(() => {
      setLockoutTime((prev) => {
        if (prev <= 1) {
          localStorage.removeItem('admin_lockout_until');
          localStorage.setItem('admin_failed_attempts', '0');
          setFailedAttempts(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutTime]);

  // Local fallback accounts (agar jika internet/offline tetap bisa login darurat)
  const getRegisteredAdmins = () => {
    try {
      const stored = localStorage.getItem('silentara_admin_accounts');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error(e);
    }
    return [
      {
        fullName: 'Aditya Warman',
        email: 'adityawarman0909@gmail.com',
        password: 'adminbbpvp2026',
        role: 'Super Admin'
      }
    ];
  };

  const [registeredAdmins, setRegisteredAdmins] = useState(getRegisteredAdmins);

  const saveRegisteredAdmins = (admins) => {
    setRegisteredAdmins(admins);
    try {
      localStorage.setItem('silentara_admin_accounts', JSON.stringify(admins));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSwitchMode = (mode) => {
    setAuthMode(mode);
    setErrors({});
    setFeedbackAlert(null);
    setFormData({
      authKey: '',
      fullName: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
  };

  const validate = () => {
    const newErrors = {};

    if (authMode === 'register') {
      if (!formData.authKey.trim()) {
        newErrors.authKey = 'Kode Otorisasi Petugas wajib diisi untuk mendaftar.';
      }
      if (!formData.fullName.trim()) {
        newErrors.fullName = 'Nama lengkap petugas wajib diisi.';
      }
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email resmi admin wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Format email tidak valid (contoh: petugas@bbpvp.id atau gmail.com).';
    }

    if (!formData.password) {
      newErrors.password = 'Kata sandi wajib diisi.';
    } else if (formData.password.length < 5) {
      newErrors.password = 'Kata sandi minimal 5 karakter.';
    }

    if (authMode === 'register') {
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'Ulangi kata sandi Anda.';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Fitur Lupa Kata Sandi (Kirim Email via Google Apps Script & Sinkronisasi Database)
  const handleForgotPassword = async () => {
    if (!formData.email.trim()) {
      setErrors({ email: 'Masukkan email aktif Anda terlebih dahulu di kolom di atas.' });
      return;
    }

    const confirmReset = window.confirm(`Kirim kata sandi pemulihan baru ke email: ${formData.email} ?`);
    if (!confirmReset) return;

    setIsResetting(true);
    setErrors({});
    setFeedbackAlert(null);

    try {
      const result = await apiForgotPassword(formData.email.trim());

      if (result.success || result.result === 'success') {
        setFeedbackAlert({
          type: 'success',
          title: 'Sandi Baru Terkirim!',
          message: `Kata sandi pemulihan telah dikirimkan ke ${formData.email}. Silakan cek kotak masuk atau folder spam.`
        });

        if (result.tempPassword) {
          setFormData((prev) => ({ ...prev, password: result.tempPassword }));

          // Sinkronkan ke cache lokal
          const admins = getRegisteredAdmins();
          const target = formData.email.trim().toLowerCase();
          const updated = admins.map((acc) => {
            if (acc.email.toLowerCase() === target) {
              return { ...acc, password: result.tempPassword };
            }
            return acc;
          });
          saveRegisteredAdmins(updated);
        }
      } else {
        setErrors({ email: result.message || 'Gagal mengirim email pemulihan. Pastikan email terdaftar.' });
      }
    } catch (err) {
      setErrors({ email: 'Terjadi kesalahan jaringan: ' + err.message });
    } finally {
      setIsResetting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockoutTime > 0) return;
    if (!validate()) return;

    setIsLoading(true);
    setErrors({});
    setFeedbackAlert(null);

    const emailInput = formData.email.trim().toLowerCase();
    const passInput = formData.password;

    if (authMode === 'register') {
      // PROSES PENDAFTARAN ADMIN DENGAN MASTER KEY
      try {
        const response = await apiRegisterAdmin({
          fullName: formData.fullName.trim(),
          email: emailInput,
          password: passInput,
          authKey: formData.authKey.trim()
        });

        if (response.success || response.result === 'success') {
          const registered = response.admin || {
            fullName: formData.fullName.trim(),
            email: emailInput,
            role: 'Petugas Inventaris'
          };

          // Simpan ke cache lokal
          const currentList = getRegisteredAdmins();
          const updated = [...currentList.filter(a => a.email.toLowerCase() !== emailInput), {
            ...registered,
            password: passInput
          }];
          saveRegisteredAdmins(updated);

          setFeedbackAlert({
            type: 'success',
            title: 'Registrasi Berhasil!',
            message: `Akun Petugas atas nama ${registered.fullName} telah aktif dan tersimpan di database Google Sheets.`
          });

          setTimeout(() => {
            handleSwitchMode('login');
            setFormData((prev) => ({
              ...prev,
              email: registered.email,
              password: passInput
            }));
          }, 1500);
        } else {
          setErrors({
            authKey: response.message || 'Registrasi ditolak oleh sistem keamanan.'
          });
        }
      } catch (err) {
        // Fallback jika Google Apps Script offline sementara
        if (formData.authKey.trim() === DEFAULT_ADMIN_AUTH_KEY) {
          const newAdmin = {
            fullName: formData.fullName.trim(),
            email: emailInput,
            password: passInput,
            role: 'Petugas Inventaris'
          };
          const currentList = getRegisteredAdmins();
          if (currentList.length >= 5) {
            setErrors({ authKey: 'Batas kuota maksimal 5 petugas admin telah tercapai.' });
            setIsLoading(false);
            return;
          }
          saveRegisteredAdmins([...currentList, newAdmin]);
          setFeedbackAlert({
            type: 'success',
            title: 'Registrasi Berhasil (Offline Mode)',
            message: `Akun ${newAdmin.fullName} tersimpan di memori perangkat ini.`
          });
          setTimeout(() => {
            handleSwitchMode('login');
            setFormData((prev) => ({ ...prev, email: newAdmin.email, password: passInput }));
          }, 1500);
        } else {
          setErrors({ authKey: 'Kode Otorisasi Petugas tidak sesuai: ' + err.message });
        }
      } finally {
        setIsLoading(false);
      }

    } else {
      // PROSES LOGIN ADMIN
      try {
        const response = await apiAdminLogin(emailInput, passInput);

        if (response.success || response.result === 'success') {
          // Reset failed attempts
          setFailedAttempts(0);
          localStorage.removeItem('admin_failed_attempts');
          localStorage.removeItem('admin_lockout_until');

          const profile = response.admin || {
            fullName: 'Admin Petugas',
            email: emailInput,
            role: 'Petugas Inventaris'
          };

          setFeedbackAlert({
            type: 'success',
            title: 'Autentikasi Berhasil!',
            message: `Selamat datang, ${profile.fullName} (${profile.role || 'Petugas'}). Menyiapkan portal...`
          });

          setTimeout(() => {
            onLoginSuccess(profile);
          }, 800);
          return;
        } else {
          throw new Error(response.message || 'Email atau kata sandi tidak cocok.');
        }
      } catch (apiErr) {
        // Fallback pengecekan lokal jika Apps Script bermasalah atau offline
        const localAccount = registeredAdmins.find(
          (acc) =>
            acc.email.toLowerCase() === emailInput &&
            (acc.password === passInput || (acc.password === 'admin' && passInput === 'admin'))
        );

        if (localAccount) {
          setFailedAttempts(0);
          localStorage.removeItem('admin_failed_attempts');

          setFeedbackAlert({
            type: 'success',
            title: 'Autentikasi Lokal Berhasil',
            message: `Selamat datang kembali, ${localAccount.fullName}.`
          });

          setTimeout(() => {
            onLoginSuccess({
              fullName: localAccount.fullName,
              email: localAccount.email,
              role: localAccount.role || 'Petugas Inventaris'
            });
          }, 800);
          return;
        }

        // Tangani kegagalan login & hitung percobaan (Brute-Force Protection)
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        localStorage.setItem('admin_failed_attempts', String(nextAttempts));

        if (nextAttempts >= 5) {
          const lockoutSeconds = 60;
          const until = Date.now() + lockoutSeconds * 1000;
          localStorage.setItem('admin_lockout_until', String(until));
          setLockoutTime(lockoutSeconds);
          setErrors({
            password: 'Terlalu banyak percobaan gagal! Akses dikunci sementara selama 60 detik demi keamanan.'
          });
        } else {
          const remaining = 5 - nextAttempts;
          setErrors({
            password: `${apiErr.message || 'Email atau kata sandi salah.'} (${remaining} kesempatan tersisa sebelum dikunci).`
          });
        }
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="max-w-md mx-auto my-6 px-4">
      
      {/* Tombol Kembali ke Portal Peminjam */}
      <button
        onClick={onBackToUserPortal}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-700 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Portal Peminjam
      </button>

      {/* Main Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-6 sm:p-8 relative overflow-hidden">
        
        {/* Accent Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500" />

        {/* Header Icon & Title */}
        <div className="text-center mb-5 pt-1">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center mx-auto mb-3 shadow-lg shadow-blue-500/25 ring-4 ring-blue-50">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {authMode === 'login' ? 'Masuk Petugas Admin' : 'Registrasi Petugas Resmi'}
          </h2>
          
          {/* Badge Proteksi Khusus 5 Petugas */}
          <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">
            <Users className="w-3.5 h-3.5 text-blue-600" />
            <span>Terproteksi • Kuota 5 Petugas BBPVP</span>
          </div>
        </div>

        {/* Tab Switcher: Masuk vs Registrasi Petugas */}
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-5 border border-slate-200/80">
          <button
            type="button"
            onClick={() => handleSwitchMode('login')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              authMode === 'login'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" /> Masuk Petugas
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('register')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              authMode === 'register'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Key className="w-3.5 h-3.5 text-amber-600" /> Daftar (Perlu Kode)
          </button>
        </div>

        {/* Lockout Warning Box jika salah 5 kali */}
        {lockoutTime > 0 && (
          <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-900 animate-pulse">
            <Clock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Akses Terkunci Sementara</span>
              <span className="text-[11px] text-rose-700">
                Terlalu banyak percobaan sandi salah. Tunggu <strong>{lockoutTime} detik</strong> untuk mencoba kembali.
              </span>
            </div>
          </div>
        )}

        {/* Feedback Alert Toast */}
        {feedbackAlert && (
          <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">{feedbackAlert.title}</span>
              <span className="text-[11px] text-emerald-700">{feedbackAlert.message}</span>
            </div>
          </div>
        )}

        {/* Information Callout */}
        {authMode === 'register' && (
          <div className="mb-5 p-3 bg-amber-50/90 border border-amber-200/90 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900">
            <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Otorisasi Petugas Diperlukan</span>
              <span className="text-[11px] text-amber-800">
                Pendaftaran hanya untuk 4–5 staf resmi BBPVP. Wajib memasukkan <strong>Kode Otorisasi Petugas</strong> yang sah.
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
          
          {/* Kolom Khusus Registrasi: Kode Otorisasi Petugas (Master Key) */}
          {authMode === 'register' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-800">
                  Kode Otorisasi Petugas <span className="text-red-500">*</span>
                </label>
                <span className="text-[10px] text-amber-700 font-semibold bg-amber-100/80 px-2 py-0.5 rounded-full">
                  Kunci Rahasia Kantor
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-amber-600">
                  <Key className="w-4 h-4" />
                </div>
                <input
                  type={showAuthKey ? 'text' : 'password'}
                  placeholder="Masukkan kode otorisasi resmi..."
                  value={formData.authKey}
                  onChange={(e) => {
                    setFormData({ ...formData, authKey: e.target.value });
                    if (errors.authKey) setErrors({ ...errors, authKey: null });
                  }}
                  className={`w-full pl-10 pr-10 py-2.5 sm:py-3 bg-amber-50/30 border rounded-xl text-slate-900 text-xs sm:text-sm transition focus:outline-none focus:ring-2 ${
                    errors.authKey
                      ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                      : 'border-amber-300 focus:border-amber-500 focus:ring-amber-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowAuthKey(!showAuthKey)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700"
                >
                  {showAuthKey ? <EyeOff className="w-4 h-4 text-amber-600" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.authKey ? (
                <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.authKey}
                </p>
              ) : (
                <p className="text-[10px] text-slate-400 mt-1">
                  Minta kode otorisasi kepada Super Admin / Pengelola Lab Inventaris.
                </p>
              )}
            </div>
          )}

          {/* Kolom Nama Lengkap (Hanya saat Registrasi) */}
          {authMode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Nama Lengkap Petugas <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Contoh: Aditya Warman"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (errors.fullName) setErrors({ ...errors, fullName: null });
                  }}
                  className={`w-full pl-10 pr-4 py-2.5 sm:py-3 bg-slate-50 border rounded-xl text-slate-900 text-xs sm:text-sm transition focus:outline-none focus:ring-2 ${
                    errors.fullName
                      ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                  }`}
                />
              </div>
              {errors.fullName && (
                <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.fullName}
                </p>
              )}
            </div>
          )}

          {/* Kolom Email Aktif */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-800">
                Email Petugas Admin <span className="text-red-500">*</span>
              </label>
              <span className="text-[10px] text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded-full">
                Tersinkron Database
              </span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                placeholder="petugas@bbpvp.id atau gmail.com"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (errors.email) setErrors({ ...errors, email: null });
                }}
                className={`w-full pl-10 pr-4 py-2.5 sm:py-3 bg-slate-50 border rounded-xl text-slate-900 text-xs sm:text-sm transition focus:outline-none focus:ring-2 ${
                  errors.email
                    ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.email}
              </p>
            )}
          </div>

          {/* Kolom Kata Sandi */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-800">
                Kata Sandi (Password) <span className="text-red-500">*</span>
              </label>
              
              {/* Tombol Lupa Kata Sandi */}
              {authMode === 'login' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={isResetting}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 focus:outline-none"
                >
                  <KeyRound className="w-3 h-3" />
                  {isResetting ? 'Mengirim Sandi...' : 'Lupa Kata Sandi?'}
                </button>
              )}
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 5 karakter..."
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value });
                  if (errors.password) setErrors({ ...errors, password: null });
                }}
                className={`w-full pl-10 pr-12 py-2.5 sm:py-3 bg-slate-50 border rounded-xl text-slate-900 text-xs sm:text-sm transition focus:outline-none focus:ring-2 ${
                  errors.password
                    ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                }`}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4 text-blue-600" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.password}
              </p>
            )}
          </div>

          {/* Kolom Konfirmasi Kata Sandi (Hanya saat Registrasi) */}
          {authMode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Ulangi Kata Sandi <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Ketik ulang kata sandi yang sama..."
                  value={formData.confirmPassword}
                  onChange={(e) => {
                    setFormData({ ...formData, confirmPassword: e.target.value });
                    if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: null });
                  }}
                  className={`w-full pl-10 pr-12 py-2.5 sm:py-3 bg-slate-50 border rounded-xl text-slate-900 text-xs sm:text-sm transition focus:outline-none focus:ring-2 ${
                    errors.confirmPassword
                      ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition focus:outline-none"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4 text-blue-600" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.confirmPassword}
                </p>
              )}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || lockoutTime > 0}
              className={`w-full py-3 px-4 rounded-xl font-bold text-white shadow-md transition flex items-center justify-center gap-2 text-xs sm:text-sm ${
                isLoading || lockoutTime > 0
                  ? 'bg-slate-400 cursor-not-allowed shadow-none'
                  : authMode === 'login'
                    ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30 active:scale-[0.99]'
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30 active:scale-[0.99]'
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>
                    {authMode === 'login' ? 'Memverifikasi Akses Petugas...' : 'Mendaftarkan Akun ke Database...'}
                  </span>
                </>
              ) : lockoutTime > 0 ? (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Terkunci ({lockoutTime}s)</span>
                </>
              ) : authMode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Masuk ke Panel Pengelola Admin</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Daftarkan Petugas Resmi</span>
                </>
              )}
            </button>
          </div>

        </form>

        {/* Footer switch prompt */}
        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          {authMode === 'login' ? (
            <p className="text-xs text-slate-500">
              Petugas baru belum punya akun?{' '}
              <button
                type="button"
                onClick={() => handleSwitchMode('register')}
                className="font-bold text-blue-600 hover:text-blue-800 hover:underline"
              >
                Daftar dengan Kode Otorisasi
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Sudah memiliki akun terdaftar?{' '}
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className="font-bold text-blue-600 hover:text-blue-800 hover:underline"
              >
                Kembali ke Form Masuk
              </button>
            </p>
          )}
        </div>

      </div>
    </div>
  );
}
