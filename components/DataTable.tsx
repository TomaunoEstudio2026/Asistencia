
import React from 'react';
import { SheetRow } from '../types';

interface DataTableProps {
  data: SheetRow[];
  loading: boolean;
}

const DataTable: React.FC<DataTableProps> = ({ data, loading }) => {
  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-12 bg-slate-200 rounded"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-xs font-semibold">
          <tr>
            <th className="px-6 py-4">Nombre</th>
            <th className="px-6 py-4">Email</th>
            <th className="px-6 py-4">Monto</th>
            <th className="px-6 py-4">Categoría</th>
            <th className="px-6 py-4">Fecha</th>
            <th className="px-6 py-4">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                <i className="fas fa-inbox text-4xl mb-3 block opacity-20"></i>
                No hay datos para mostrar.
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr key={row.id} className="hover:bg-indigo-50/30 transition-colors group">
                <td className="px-6 py-4 font-medium text-slate-900">{row.nombre}</td>
                <td className="px-6 py-4 text-slate-600">{row.email}</td>
                <td className="px-6 py-4 font-mono text-indigo-600">${row.monto.toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                    {row.categoria}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-500 text-sm">{row.fecha}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                    <span className="text-xs text-green-700">Guardado</span>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
