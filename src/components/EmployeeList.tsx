import React from 'react';
import { 
  Users, 
  Mail, 
  Trash2, 
  Edit2, 
  ChevronRight, 
  ShieldCheck, 
  Clock, 
  Plus, 
  X,
  RefreshCw
} from 'lucide-react';
import { Employee, Shift } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { collection, addDoc, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { startOfDay, isBefore, isAfter, isSameDay, format } from 'date-fns';
import { it } from 'date-fns/locale';

interface EmployeeListProps {
  employees: Employee[];
  shifts: Shift[];
}

export function EmployeeList({ employees, shifts }: EmployeeListProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminare questo dipendente? Tutti i suoi turni verranno mantenuti.')) return;
    try {
      await deleteDoc(doc(db, 'employees', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `employees/${id}`);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Dipendenti</h2>
          <p className="text-slate-500">Gestisci il tuo team ({employees.length} membri)</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl hover:bg-slate-800 transition-all font-bold shadow-lg shadow-slate-200"
        >
          <Plus size={20} />
          Nuovo Dipendente
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {employees.map(emp => (
          <motion.div 
            layoutId={emp.id}
            key={emp.id} 
            className="group bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-100 transition-all cursor-pointer relative overflow-hidden"
            onClick={() => setSelectedEmployee(emp)}
          >
             <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight className="text-slate-300" />
             </div>

            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold uppercase shadow-inner">
                {emp.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">{emp.name}</h3>
                <p className="text-sm text-slate-500 flex items-center gap-1"><Mail size={12} /> {emp.email}</p>
              </div>
            </div>

            <div className="flex gap-2 mb-6">
              <span className="text-[10px] bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-bold uppercase tracking-wider border border-blue-100">
                {emp.role}
              </span>
              {emp.preferredDays && emp.preferredDays.length > 0 && (
                <span className="text-[10px] bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full font-bold uppercase tracking-wider border border-emerald-100">
                  {emp.preferredDays.length} Pref.
                </span>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-50">
              <div className="flex -space-x-2">
                {[1,2,3].map(i => (
                   <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[8px] font-bold text-slate-400">
                      {emp.name.charAt(0)}
                   </div>
                ))}
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); handleDelete(emp.id); }}
                className="p-2 text-slate-300 hover:text-red-500 transition-colors"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {isAdding && <EmployeeForm onClose={() => setIsAdding(false)} />}
        {selectedEmployee && (
          <EmployeeDetails 
            employee={selectedEmployee} 
            shifts={shifts} 
            onClose={() => setSelectedEmployee(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function EmployeeForm({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({ name: '', email: '', role: 'Dipendente' });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await addDoc(collection(db, 'employees'), formData);
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'employees');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-3xl shadow-2xl z-50 p-8"
      >
        <h3 className="text-2xl font-bold mb-6">Nuovo Dipendente</h3>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500 uppercase tracking-wider">Nome e Cognome</label>
            <input 
              required
              className="w-full p-4 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none" 
              placeholder="Mario Rossi"
              value={formData.name}
              onChange={v => setFormData({...formData, name: v.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500 uppercase tracking-wider">Email</label>
            <input 
              required
              type="email"
              className="w-full p-4 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none" 
              placeholder="mario@azienda.it"
              value={formData.email}
              onChange={v => setFormData({...formData, email: v.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500 uppercase tracking-wider">Ruolo</label>
            <select 
              className="w-full p-4 border border-slate-200 rounded-2xl bg-white outline-none"
              value={formData.role}
              onChange={v => setFormData({...formData, role: v.target.value})}
            >
              <option>Dipendente</option>
              <option>Amministratore</option>
              <option>Supervisore</option>
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-colors">Annulla</button>
            <button type="submit" disabled={isSaving} className="flex-1 py-4 font-bold bg-primary text-white rounded-2xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20">
              {isSaving ? 'Salvataggio...' : 'Crea'}
            </button>
          </div>
        </form>
      </motion.div>
    </>
  );
}

function EmployeeDetails({ employee, shifts, onClose }: { employee: Employee, shifts: Shift[], onClose: () => void }) {
  const today = startOfDay(new Date());
  const [preferredDays, setPreferredDays] = useState<number[]>(employee.preferredDays || []);
  const [isSavingPref, setIsSavingPref] = useState(false);
  
  const toggleDay = (day: number) => {
    setPreferredDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const savePreferences = async () => {
    setIsSavingPref(true);
    try {
      await setDoc(doc(db, 'employees', employee.id), { preferredDays }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `employees/${employee.id}`);
    } finally {
      setIsSavingPref(false);
    }
  };

  const pastShifts = shifts
    .filter(s => isBefore(new Date(s.date), today))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const upcomingShifts = shifts
    .filter(s => isAfter(new Date(s.date), today) || isSameDay(new Date(s.date), today))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const weekDays = [
    { label: 'D', value: 0 },
    { label: 'L', value: 1 },
    { label: 'M', value: 2 },
    { label: 'M', value: 3 },
    { label: 'G', value: 4 },
    { label: 'V', value: 5 },
    { label: 'S', value: 6 },
  ];

  return (
    <>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
      />
      <motion.div 
        layoutId={employee.id}
        className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-white shadow-2xl z-50 flex flex-col"
      >
        <div className="p-8 bg-slate-900 text-white">
          <div className="flex items-center justify-between mb-8">
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronRight className="rotate-180" /></button>
            <div className="flex gap-2">
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors"><Edit2 size={18} /></button>
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors"><Trash2 size={18} /></button>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-blue-500 rounded-3xl flex items-center justify-center text-3xl font-bold uppercase ring-4 ring-white/10">
              {employee.name.charAt(0)}
            </div>
            <div>
              <h3 className="text-3xl font-bold">{employee.name}</h3>
              <p className="text-slate-400 flex items-center gap-1 mt-1"><Mail size={14} /> {employee.email}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <ShieldCheck size={14} className="text-emerald-500" /> Giorni Preferiti
              </h4>
              <button 
                onClick={savePreferences}
                disabled={isSavingPref}
                className="text-[10px] font-bold text-primary hover:underline flex items-center gap-2"
              >
                <span className="inline-flex items-center justify-center">
                  {isSavingPref ? <RefreshCw className="animate-spin w-3 h-3" /> : null}
                </span>
                <span>Salva Preferenze</span>
              </button>
            </div>
            <div className="flex justify-between gap-1">
              {weekDays.map(day => (
                <button
                  key={day.value}
                  onClick={() => toggleDay(day.value)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    preferredDays.includes(day.value)
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200 scale-110'
                      : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Clock size={14} className="text-blue-500" /> Prossimi Turni
            </h4>
            <div className="space-y-3">
              {upcomingShifts.map(s => (
                <div key={s.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{format(new Date(s.date), 'EEEE d MMMM', { locale: it })}</p>
                    <p className="text-xs text-slate-500 uppercase font-semibold">{s.startTime} - {s.endTime} • {s.type || 'Standard'}</p>
                  </div>
                  <ChevronRight size={16} className="text-slate-300" />
                </div>
              ))}
              {upcomingShifts.length === 0 && <p className="text-center py-8 text-slate-400 italic">Nessun turno in programma</p>}
            </div>
          </section>

          <section className="space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Storico Recente</h4>
            <div className="space-y-3 opacity-60">
              {pastShifts.map(s => (
                <div key={s.id} className="p-4 rounded-2xl border border-dashed border-slate-200 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-600">{format(new Date(s.date), 'dd/MM/yyyy')}</span>
                  <span className="text-slate-400">{s.startTime} - {s.endTime}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </motion.div>
    </>
  );
}
