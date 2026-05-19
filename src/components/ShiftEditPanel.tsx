import React, { useState, useMemo } from 'react';
import { 
  X, 
  Save, 
  RefreshCw, 
  Zap
} from 'lucide-react';
import { motion } from 'motion/react';
import { doc, setDoc, deleteDoc, collection, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Employee, Shift, AppSettings } from '../types';

interface ShiftEditPanelProps {
  shift: Shift;
  employees: Employee[];
  allShifts: Shift[];
  settings: AppSettings;
  onClose: () => void;
}

export function ShiftEditPanel({ shift, employees, allShifts, settings, onClose }: ShiftEditPanelProps) {
  const [formData, setFormData] = useState<Partial<Shift>>({ ...shift });
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isNew = shift.id.startsWith('new-');

  const substitutes = useMemo(() => {
    if (!formData.date || !formData.startTime || !formData.endTime) return [];

    const shiftDate = new Date(formData.date);
    const [startH, startM] = (formData.startTime || '').split(':').map(Number);
    const [endH, endM] = (formData.endTime || '').split(':').map(Number);
    const shiftStart = new Date(shiftDate); shiftStart.setHours(startH, startM);
    const shiftEnd = new Date(shiftDate); shiftEnd.setHours(endH, endM);

    return employees.map(emp => {
      if (emp.id === shift.employeeId) return null;

      const empShifts = allShifts.filter(s => s.employeeId === emp.id && s.id !== shift.id);
      
      const overlapShift = empShifts.find(s => {
        const d = new Date(s.date);
        const [h1, m1] = s.startTime.split(':').map(Number);
        const [h2, m2] = s.endTime.split(':').map(Number);
        const sStart = new Date(d); sStart.setHours(h1, m1);
        const sEnd = new Date(d); sEnd.setHours(h2, m2);
        return (shiftStart < sEnd && shiftEnd > sStart);
      });

      if (overlapShift) return { ...emp, status: 'unavailable', reason: `Già impegnato (${overlapShift.startTime}-${overlapShift.endTime})` };

      let minRestViolation = false;
      empShifts.forEach(s => {
        const d = new Date(s.date);
        const [h1, m1] = s.startTime.split(':').map(Number);
        const [h2, m2] = s.endTime.split(':').map(Number);
        const sStart = new Date(d); sStart.setHours(h1, m1);
        const sEnd = new Date(d); sEnd.setHours(h2, m2);

        if (sEnd <= shiftStart) {
          const diff = (shiftStart.getTime() - sEnd.getTime()) / (1000 * 60 * 60);
          if (diff < settings.restBetweenShifts) minRestViolation = true;
        }
        if (sStart >= shiftEnd) {
          const diff = (sStart.getTime() - shiftEnd.getTime()) / (1000 * 60 * 60);
          if (diff < settings.restBetweenShifts) minRestViolation = true;
        }
      });

      if (minRestViolation) return { ...emp, status: 'warning', reason: `Riposo < ${settings.restBetweenShifts}h` };

      const isPreferred = emp.preferredDays?.includes(shiftDate.getDay());
      return { 
        ...emp, 
        status: 'available', 
        isPreferred,
        reason: isPreferred ? 'Giorno Preferito' : 'Disponibile' 
      };
    }).filter((e): e is any => e !== null);
  }, [formData, employees, allShifts, settings, shift.id]);

  const replaceEmployee = async (newEmpId: string) => {
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'shifts', shift.id), { ...formData, employeeId: newEmpId }, { merge: true });
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shifts/${shift.id}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (isNew) {
        const { id, ...data } = formData;
        await addDoc(collection(db, 'shifts'), data);
      } else {
        await setDoc(doc(db, 'shifts', shift.id), formData, { merge: true });
      }
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, isNew ? 'shifts' : `shifts/${shift.id}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Eliminare questo turno?')) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'shifts', shift.id));
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shifts/${shift.id}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
      />
      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-[101] flex flex-col p-8"
      >
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-bold text-slate-900">{isNew ? 'Nuovo Turno' : 'Dettaglio Turno'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400"><X /></button>
        </div>

        <div className="space-y-6 flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <div className="space-y-4">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Configurazione</label>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400">Assegnato a</label>
              <select 
                value={formData.employeeId} 
                onChange={e => setFormData({...formData, employeeId: e.target.value})}
                className="w-full p-3 border border-slate-200 rounded-xl bg-white outline-none"
              >
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400">Data</label>
              <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400">Inizio</label>
                <input type="time" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl outline-none" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400">Fine</label>
                <input type="time" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl outline-none" />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <RefreshCw size={14} className="text-blue-500" /> Sostituti Consigliati
            </label>
            <div className="space-y-2">
              {substitutes.map((sub: any) => (
                <button
                  key={sub.id}
                  onClick={() => replaceEmployee(sub.id)}
                  disabled={sub.status === 'unavailable' || isSaving}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    sub.status === 'available' ? 'border-emerald-100 bg-emerald-50/30 hover:bg-emerald-100/50' : sub.status === 'warning' ? 'border-orange-100 bg-orange-50/30 hover:bg-orange-100/50' : 'border-slate-100 bg-slate-50 opacity-40 cursor-not-allowed'
                  }`}
                >
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{sub.name}</p>
                      {sub.isPreferred && <span className="bg-emerald-500 text-white text-[8px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-0.5"><Zap size={8} fill="white" /> Pref</span>}
                    </div>
                    <p className={`text-[10px] font-medium uppercase tracking-tight ${sub.status === 'available' ? (sub.isPreferred ? 'text-emerald-600' : 'text-slate-500') : sub.status === 'warning' ? 'text-orange-600' : 'text-slate-400'}`}>{sub.reason}</p>
                  </div>
                  {sub.status !== 'unavailable' && <span className="text-[10px] bg-white px-3 py-1 rounded-full border shadow-inner font-bold text-slate-600">Sostituisci</span>}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col gap-3 mt-auto">
          <button 
            onClick={handleSave} 
            disabled={isSaving} 
            className="w-full bg-primary text-white py-4 rounded-2xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
          >
            <span className="inline-flex items-center justify-center">
              {isSaving ? <RefreshCw className="animate-spin" /> : <Save size={20} />}
            </span>
            <span>{isNew ? 'Crea Turno' : 'Salva Modifiche'}</span>
          </button>
          {!isNew && <button onClick={handleDelete} disabled={isDeleting} className="w-full text-red-500 hover:text-red-600 py-2 font-bold text-sm transition-all">Elimina turno</button>}
          {isNew && <button onClick={onClose} className="w-full text-slate-500 hover:text-slate-600 py-2 font-bold text-sm transition-all">Annulla</button>}
        </div>
      </motion.div>
    </>
  );
}
