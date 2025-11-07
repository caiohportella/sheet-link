'use client';

import { useState } from 'react';

interface FormData {
  data: string;
  horario: string;
  area: string;
  hostname: string;
  usuario: string;
  descricao: string;
}

interface Notification {
  type: 'success' | 'error';
  message: string;
}

export default function Home() {
  const [formData, setFormData] = useState<FormData>({
    data: '',
    horario: '',
    area: '',
    hostname: '',
    usuario: '',
    descricao: '',
  });

  const [loading, setLoading] = useState<'sheet' | 'email' | null>(null);
  const [notification, setNotification] = useState<Notification | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  // Format date to dd/mm/yyyy
  const formatDate = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.data) {
      newErrors.data = 'Data é obrigatória';
    }

    if (!formData.horario) {
      newErrors.horario = 'Horário é obrigatório';
    }

    if (!formData.area) {
      newErrors.area = 'Área é obrigatória';
    }

    if (!formData.hostname) {
      newErrors.hostname = 'Hostname é obrigatório';
    }

    if (!formData.usuario) {
      newErrors.usuario = 'Usuário é obrigatório';
    }

    if (!formData.descricao) {
      newErrors.descricao = 'Descrição é obrigatória';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Show notification
  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field
    if (errors[name as keyof FormData]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name as keyof FormData];
        return newErrors;
      });
    }
  };

  // Handle date change (convert to dd/mm/yyyy)
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dateValue = e.target.value;
    if (dateValue) {
      const formatted = formatDate(dateValue);
      setFormData((prev) => ({ ...prev, data: formatted }));
      if (errors.data) {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors.data;
          return newErrors;
        });
      }
    } else {
      setFormData((prev) => ({ ...prev, data: '' }));
    }
  };

  // Get date input value (convert from dd/mm/yyyy to YYYY-MM-DD)
  const getDateInputValue = (): string => {
    if (!formData.data) return '';
    const [day, month, year] = formData.data.split('/');
    if (day && month && year) {
      return `${year}-${month}-${day}`;
    }
    return '';
  };

  // Handle save to sheet
  const handleSaveToSheet = async () => {
    if (!validateForm()) {
      showNotification('error', 'Por favor, preencha todos os campos obrigatórios');
      return;
    }

    setLoading('sheet');
    try {
      const response = await fetch('/api/save-to-sheet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.details || data.error || 'Erro ao salvar na planilha');
      }

      showNotification('success', data.message || 'Dados salvos na planilha com sucesso!');
    } catch (error) {
      showNotification(
        'error',
        error instanceof Error ? error.message : 'Erro ao salvar na planilha'
      );
    } finally {
      setLoading(null);
    }
  };

  // Handle send email
  const handleSendEmail = async () => {
    if (!validateForm()) {
      showNotification('error', 'Por favor, preencha todos os campos obrigatórios');
      return;
    }

    setLoading('email');
    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.details || data.error || 'Erro ao enviar email');
      }

      showNotification('success', data.message || 'Email enviado com sucesso!');
    } catch (error) {
      showNotification(
        'error',
        error instanceof Error ? error.message : 'Erro ao enviar email'
      );
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 py-12 px-4 sm:px-6 lg:px-8">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="max-w-3xl mx-auto relative z-10">
        {/* Header Card */}
        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 mb-6 shadow-2xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-linear-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-linear-to-r from-white to-slate-300 bg-clip-text text-transparent">
                Formulário de Serviços Prestados
              </h1>
            </div>
          </div>
          <p className="text-slate-400 text-sm ml-16">
            Preencha os dados abaixo e salve na planilha ou envie por email
          </p>
        </div>

        {/* Main Form Card */}
        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 shadow-2xl">
          {/* Notification */}
          {notification && (
            <div
              className={`mb-6 p-4 rounded-xl border backdrop-blur-sm transition-all duration-300 ${
                notification.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-red-500/10 text-red-400 border-red-500/30'
              }`}
            >
              <div className="flex items-center gap-3">
                {notification.type === 'success' ? (
                  <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                )}
                <span className="font-medium flex-1">{notification.message}</span>
                <button
                  onClick={() => setNotification(null)}
                  className="text-slate-400 hover:text-white transition-colors ml-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          <form className="space-y-6">
            {/* Data */}
            <div>
              <label htmlFor="data" className="block text-sm font-medium text-slate-300 mb-2">
                Data <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                id="data"
                name="data"
                value={getDateInputValue()}
                onChange={handleDateChange}
                className={`w-full px-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-500 
                  focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all
                  ${errors.data 
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/50' 
                    : 'border-slate-600/50 hover:border-slate-500/50'
                  }`}
              />
              {errors.data && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.data}
                </p>
              )}
            </div>

            {/* Horário */}
            <div>
              <label htmlFor="horario" className="block text-sm font-medium text-slate-300 mb-2">
                Horário <span className="text-red-400">*</span>
              </label>
              <input
                type="time"
                id="horario"
                name="horario"
                value={formData.horario}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-500 
                  focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all
                  ${errors.horario 
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/50' 
                    : 'border-slate-600/50 hover:border-slate-500/50'
                  }`}
              />
              {errors.horario && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.horario}
                </p>
              )}
            </div>

            {/* Área */}
            <div>
              <label htmlFor="area" className="block text-sm font-medium text-slate-300 mb-2">
                Área <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="area"
                name="area"
                value={formData.area}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-500 
                  focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all
                  ${errors.area 
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/50' 
                    : 'border-slate-600/50 hover:border-slate-500/50'
                  }`}
                placeholder="Ex: TI, Suporte, etc."
              />
              {errors.area && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.area}
                </p>
              )}
            </div>

            {/* Hostname */}
            <div>
              <label htmlFor="hostname" className="block text-sm font-medium text-slate-300 mb-2">
                Hostname <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="hostname"
                name="hostname"
                value={formData.hostname}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-500 
                  focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all
                  ${errors.hostname 
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/50' 
                    : 'border-slate-600/50 hover:border-slate-500/50'
                  }`}
                placeholder="Ex: PC-001, SERVER-01, etc."
              />
              {errors.hostname && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.hostname}
                </p>
              )}
            </div>

            {/* Usuário */}
            <div>
              <label htmlFor="usuario" className="block text-sm font-medium text-slate-300 mb-2">
                Usuário <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="usuario"
                name="usuario"
                value={formData.usuario}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-500 
                  focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all
                  ${errors.usuario 
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/50' 
                    : 'border-slate-600/50 hover:border-slate-500/50'
                  }`}
                placeholder="Nome do usuário"
              />
              {errors.usuario && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.usuario}
                </p>
              )}
            </div>

            {/* Descrição */}
            <div>
              <label htmlFor="descricao" className="block text-sm font-medium text-slate-300 mb-2">
                Descrição dos Serviços Prestados <span className="text-red-400">*</span>
              </label>
              <textarea
                id="descricao"
                name="descricao"
                value={formData.descricao}
                onChange={handleChange}
                rows={4}
                className={`w-full px-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-500 
                  focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all resize-none
                  ${errors.descricao 
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/50' 
                    : 'border-slate-600/50 hover:border-slate-500/50'
                  }`}
                placeholder="Descreva os serviços prestados..."
              />
              {errors.descricao && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.descricao}
                </p>
              )}
            </div>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6">
              <button
                type="button"
                onClick={handleSaveToSheet}
                disabled={loading !== null}
                className={`group relative flex-1 px-6 py-4 rounded-xl font-medium text-white 
                  transition-all duration-200 overflow-hidden
                  ${loading === 'sheet'
                    ? 'bg-indigo-500/50 cursor-not-allowed'
                    : 'bg-linear-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-[0.98]'
                  }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading === 'sheet' ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Salvando...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Salvar na Planilha
                    </>
                  )}
                </span>
                {!loading && (
                  <div className="absolute inset-0 bg-linear-to-r from-white/0 via-white/10 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                )}
              </button>

              <button
                type="button"
                onClick={handleSendEmail}
                disabled={loading !== null}
                className={`group relative flex-1 px-6 py-4 rounded-xl font-medium text-white 
                  transition-all duration-200 overflow-hidden
                  ${loading === 'email'
                    ? 'bg-emerald-500/50 cursor-not-allowed'
                    : 'bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] active:scale-[0.98]'
                  }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading === 'email' ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Enviando...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      Anexar no Email
                    </>
                  )}
                </span>
                {!loading && (
                  <div className="absolute inset-0 bg-linear-to-r from-white/0 via-white/10 to-white/0 -translate-x group-hover:translate-x-full transition-transform duration-1000"></div>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
