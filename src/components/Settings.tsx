import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Trash2, 
  RefreshCw, 
  Clock, 
  Users, 
  ShieldCheck, 
  Zap,
  Save,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { AppSettings } from '../types';
import { doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export function Settings({ settings }: { settings: AppSettings }) {
  const [formData, setFormData] = useState(settings);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'global'), formData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'settings/global');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8 animate-in slide-in-from-right-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Impostazioni</h2>
          <p className="text-slate-500">Configura le regole di generazione e preferenze</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 bg-primary text-white px-8 py-3 rounded-2xl hover:bg-primary/90 transition-all font-bold shadow-lg shadow-primary/20"
        >
          <span className="inline-flex items-center justify-center">
            {isSaving ? (
              <RefreshCw key="loading" className="animate-spin" size={20} />
            ) : (
              <Save key="save" size={20} />
            )}
          </span>
          <span>Salva Configurazioni</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SettingCard 
          icon={<Clock size={20} className="text-blue-500" />} 
          title="Vincoli Temporali" 
          description="Gestisci la durata e i riposi obbligatori"
        >
          <div className="space-y-4 mt-6">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Max ore per turno</label>
              <input 
                type="number" 
                value={formData.maxHoursPerShift} 
                onChange={e => setFormData({...formData, maxHoursPerShift: parseInt(e.target.value)})}
                className="w-20 p-2 border border-slate-200 rounded-lg text-center"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Min riposo tra turni (h)</label>
              <input 
                type="number" 
                value={formData.restBetweenShifts} 
                onChange={e => setFormData({...formData, restBetweenShifts: parseInt(e.target.value)})}
                className="w-20 p-2 border border-slate-200 rounded-lg text-center"
              />
            </div>
          </div>
        </SettingCard>

        <SettingCard 
          icon={<Users size={20} className="text-emerald-500" />} 
          title="Fabbisogno Personale" 
          description="Configura la copertura minima richiesta"
        >
          <div className="space-y-4 mt-6">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Minima presenza</label>
              <input 
                type="number" 
                value={formData.minStaffPerShift} 
                onChange={e => setFormData({...formData, minStaffPerShift: parseInt(e.target.value)})}
                className="w-20 p-2 border border-slate-200 rounded-lg text-center"
              />
            </div>
          </div>
        </SettingCard>

        <SettingCard 
          icon={<MessageSquare size={20} className="text-amber-500" />} 
          title="Istruzioni AI Personalizzate" 
          description="Modifica il comportamento dell'algoritmo"
          className="md:col-span-2"
        >
          <textarea 
            placeholder="Es. Dai priorità ai turni di notte per i dipendenti con ruolo Senior..."
            className="w-full h-32 p-4 mt-4 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 bg-slate-50 border-dashed"
            value={formData.customPrompt}
            onChange={e => setFormData({...formData, customPrompt: e.target.value})}
          />
        </SettingCard>
      </div>

      <div className="pt-8 border-t border-slate-200">
        <h4 className="text-red-500 font-bold mb-4 flex items-center gap-2">
           <AlertCircle size={18} /> Zona Pericolo
        </h4>
        <button className="bg-red-50 text-red-600 px-6 py-3 rounded-2xl font-bold hover:bg-red-100 transition-all flex items-center gap-2 text-sm">
           <Trash2 size={18} /> Resetta tutti i dati salvati
        </button>
      </div>
    </div>
  );
}

function SettingCard({ icon, title, description, children, className }: any) {
  return (
    <div className={`bg-white p-6 rounded-3xl border border-slate-200 shadow-sm transition-all hover:shadow-md ${className}`}>
      <div className="flex items-start gap-4">
        <div className="p-3 bg-slate-50 rounded-2xl">{icon}</div>
        <div>
          <h3 className="font-bold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
