import React, { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Zap, 
  RefreshCw, 
  Plus
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { it } from 'date-fns/locale';
import { AnimatePresence } from 'motion/react';
import { collection, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Employee, Shift, AppSettings } from '../types';
import { ShiftEditPanel } from './ShiftEditPanel';
import { ExportModal } from './ExportModal';

interface ShiftCalendarProps {
  shifts: Shift[];
  employees: Employee[];
  settings: AppSettings;
  currentDate: Date;
  setCurrentDate: React.Dispatch<React.SetStateAction<Date>>;
}

export function ShiftCalendar({ shifts, employees, settings, currentDate, setCurrentDate }: ShiftCalendarProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const handleAddShift = (day: Date) => {
    if (employees.length === 0) return alert('Aggiungi prima dei dipendenti.');
    
    const newShift: Shift = {
      id: `new-${Date.now()}`,
      date: format(day, 'yyyy-MM-dd'),
      employeeId: employees[0].id,
      startTime: '09:00',
      endTime: '18:00',
      type: 'Standard'
    };
    setEditingShift(newShift);
  };

  const autoGenerate = async () => {
    if (employees.length === 0) return alert('Dati mancanti.');
    setIsGenerating(true);
    try {
      const response = await fetch('/api/generate-shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employees: employees.map(e => ({ 
            id: e.id,
            name: e.name,
            role: e.role,
            preferredDaysNames: e.preferredDays?.map(d => ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'][d]) || [] 
          })),
          startDate: format(monthStart, 'yyyy-MM-dd'),
          endDate: format(monthEnd, 'yyyy-MM-dd'),
          rules: `Turni di max ${settings.maxHoursPerShift}h. Riposo minimo tra i turni: ${settings.restBetweenShifts}h. Copertura minima richiesta: ${settings.minStaffPerShift} persone per turno. ${settings.customPrompt}`
        })
      });
      const data = await response.json();
      const shiftsArray = Array.isArray(data) ? data : (data.shifts || []);
      for (const shift of shiftsArray) {
        try {
          await addDoc(collection(db, 'shifts'), shift);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'shifts');
        }
      }
    } catch (err: any) { 
      if (err instanceof Error && err.message.startsWith('{')) {
        // Already handled
      } else {
        alert(err.message); 
      }
    } finally { setIsGenerating(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h2 className="text-3xl font-bold text-slate-900">Calendario e Turni</h2><p className="text-slate-500 lowercase first-letter:uppercase">{format(currentDate, 'MMMM yyyy', { locale: it })}</p></div>
        <div className="flex flex-wrap gap-2">
          <button onClick={prevMonth} className="p-2 hover:bg-white rounded-lg border border-slate-200 transition-colors bg-white/50"><ChevronLeft size={20} /></button>
          <button onClick={nextMonth} className="p-2 hover:bg-white rounded-lg border border-slate-200 transition-colors bg-white/50"><ChevronRight size={20} /></button>
          <button onClick={() => setShowExportModal(true)} className="flex items-center gap-2 bg-white text-slate-700 border border-slate-200 px-4 py-2 rounded-xl hover:bg-slate-50 transition-all font-semibold shadow-sm"><Download size={18} />Report</button>
          <button 
            onClick={autoGenerate} 
            disabled={isGenerating} 
            className="flex items-center gap-2 bg-primary text-white px-6 py-2 rounded-xl hover:bg-primary/90 transition-all font-bold disabled:opacity-50 shadow-lg shadow-primary/20"
          >
            <span className="inline-flex items-center justify-center">
              {isGenerating ? <RefreshCw className="animate-spin" size={18} /> : <Zap size={18} />}
            </span>
            <span>AI Genera</span>
          </button>
        </div>
      </div>
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/50">
          {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(d => <div key={d} className="py-4 text-center font-bold text-[10px] uppercase tracking-widest text-slate-400 border-r border-slate-200 last:border-r-0">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {monthDays.map((day, i) => {
            const dayShifts = shifts.filter(s => isSameDay(new Date(s.date), day));
            const isToday = isSameDay(day, new Date());
            return (
              <div 
                key={i} 
                className={`group min-h-[140px] p-2 border-r border-b border-slate-100 hover:bg-slate-50 transition-colors relative ${i % 7 === 6 ? 'border-r-0' : ''}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-lg ${isToday ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-slate-400'}`}>
                    {format(day, 'd')}
                  </span>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddShift(day);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-primary transition-all rounded-md hover:bg-white hover:shadow-sm"
                    title="Aggiungi turno"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {dayShifts.map((s: any) => (
                    <div key={s.id} onClick={() => setEditingShift(s)} className="group text-[10px] p-2 bg-blue-50/50 text-blue-700 rounded-xl border border-blue-100 truncate shadow-sm cursor-pointer hover:bg-blue-100 hover:border-blue-200 transition-all relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 h-full bg-blue-600 rounded-full" />
                      <span className="font-bold block truncate">{employees.find((e:any) => e.id === s.employeeId)?.name || 'N/A'}</span>
                      <span className="text-blue-500/80 font-medium">{s.startTime} - {s.endTime}</span>
                      <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white p-0.5 rounded shadow-sm border border-blue-200"><Plus size={8} className="rotate-45" /></div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <AnimatePresence>
        {editingShift && <ShiftEditPanel shift={editingShift} employees={employees} allShifts={shifts} settings={settings} onClose={() => setEditingShift(null)} />}
        {showExportModal && <ExportModal employees={employees} shifts={shifts} onClose={() => setShowExportModal(false)} />}
      </AnimatePresence>
    </div>
  );
}
