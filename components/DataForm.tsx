import React, { useState } from 'react';
import { validateDataEntry } from '../services/geminiService';
// Fix: Renamed import to sendToSheet to match the exported function in services/gasService.ts
import { sendToSheet } from '../services/gasService';

interface DataFormProps {
  onSuccess: (data: any) => void;
}

const DataForm: React.FC<DataFormProps> = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    monto: '',
    categoria: 'Servicios',
    notas: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus({ type: null, message: '' });

    try {
      // 1. Validación opcional con IA
      const validation = await validateDataEntry(formData);
      if (!validation.isValid) {
        setStatus({ type: 'error', message: `Validación: ${validation.reason}` });
        setSubmitting(false);
        return;
      }

      // 2. Envío a la planilla
      // Fix: Call sendToSheet instead of non-existent sendDataToSheet
      const response = await sendToSheet({
        ...formData,
        action: 'add'
      });

      if (response.status === 'success') {
        const newEntry = {
          ...formData,
          id: Math.random().toString(36).substr(2, 9),
          monto: parseFloat(formData.monto) || 0,
          fecha: new Date().toLocaleDateString()
        };

        setStatus({ type: 'success', message: '¡Datos enviados correctamente!' });
        onSuccess(newEntry);
        setFormData({ nombre: '', email: '', monto: '', categoria: 'Servicios', notas: '' });
      } else {
        throw new Error(response.message);
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Error al escribir. Verifica el código de Google Apps Script.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
          <i className="fas fa-paper-plane text-xl"></i>
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Cargar Nuevo Registro</h2>
          <p className="text-sm text-slate-500">Sincronización directa con Google Sheets.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Nombre</label>
            <input
              required
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Email</label>
            <input
              required
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Monto</label>
            <input
              required
              type="number"
              name="monto"
              value={formData.monto}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Categoría</label>
            <select
              name="categoria"
              value={formData.categoria}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option>Servicios</option>
              <option>Ventas</option>
              <option>Gastos</option>
              <option>Otros</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase">Notas</label>
          <textarea
            name="notas"
            value={formData.notas}
            onChange={handleChange}
            rows={2}
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
          ></textarea>
        </div>

        {status.type && (
          <div className={`p-3 rounded-lg text-sm ${status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {status.message}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`w-full py-3 rounded-xl font-bold text-white transition-all shadow-lg ${submitting ? 'bg-slate-400' : 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98]'}`}
        >
          {submitting ? <i className="fas fa-spinner animate-spin mr-2"></i> : null}
          {submitting ? 'Procesando...' : 'Guardar en Planilla'}
        </button>
      </form>
    </div>
  );
};

export default DataForm;