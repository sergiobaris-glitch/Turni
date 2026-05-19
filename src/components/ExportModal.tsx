import React, { useState } from 'react';
import { X, Download, FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval as getDaysInterval } from 'date-fns';
import { it } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Employee, Shift } from '../types';

interface ExportModalProps {
  employees: Employee[];
  shifts: Shift[];
  onClose: () => void;
}

export function ExportModal({ employees, shifts, onClose }: ExportModalProps) {
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [selectedEmpId, setSelectedEmpId] = useState<string>('all');
  const [formatType, setFormatType] = useState<'pdf' | 'csv'>('pdf');

  const generateReport = () => {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    const dateInterval = getDaysInterval({ start, end });
    const filteredEmployees = selectedEmpId === 'all' ? employees : employees.filter(e => e.id === selectedEmpId);

    const reportData = filteredEmployees.map(emp => {
      const empShifts = shifts.filter(s => s.employeeId === emp.id);
      let workedDays = 0, sickDays = 0, restDays = 0;
      const shiftDetails: any[] = [];

      dateInterval.forEach(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const dayShifts = empShifts.filter(s => s.date === dayStr);
        if (dayShifts.length > 0) {
          const isSick = dayShifts.some(s => s.type?.toLowerCase().includes('malattia'));
          const isRest = dayShifts.some(s => s.type?.toLowerCase().includes('riposo'));
          if (isSick) { sickDays++; shiftDetails.push({ date: dayStr, detail: 'MALATTIA', type: 'sick' }); }
          else if (isRest) { restDays++; shiftDetails.push({ date: dayStr, detail: 'RIPOSO', type: 'rest' }); }
          else { workedDays++; shiftDetails.push({ date: dayStr, detail: dayShifts.map(s => `${s.startTime}-${s.endTime}`).join(', '), type: 'work' }); }
        } else { restDays++; shiftDetails.push({ date: dayStr, detail: 'RIPOSO', type: 'rest' }); }
      });

      return { name: emp.name, workedDays, sickDays, restDays, details: shiftDetails };
    });

    if (formatType === 'csv') {
      const headers = ['Dipendente', 'Giorno', 'Dettaglio', 'Stato'];
      const rows = reportData.flatMap(data => [
        ...data.details.map(d => [data.name, d.date, d.detail, d.type].join(',')),
        [data.name, 'RIEPILOGO', `Lavorati: ${data.workedDays} | Malattia: ${data.sickDays} | Riposo: ${data.restDays}`, ''].join(',')
      ]);
      const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `report_${startDate}_${endDate}.csv`;
      link.click();
    } else {
      const doc = new jsPDF();
      reportData.forEach((data, index) => {
        if (index > 0) doc.addPage();
        doc.setFontSize(18); doc.text('Report Turni', 14, 20);
        doc.setFontSize(14); doc.setTextColor(59, 130, 246); doc.text(`Dipendente: ${data.name}`, 14, 40);
        doc.setFontSize(10); doc.setTextColor(100, 116, 139); doc.text(`Lavorati: ${data.workedDays} | Malattia: ${data.sickDays} | Riposo: ${data.restDays}`, 14, 48);
        autoTable(doc, {
          startY: 55,
          head: [['Data', 'Stato/Orario', 'Tipo']],
          body: data.details.map(d => [format(parseISO(d.date), 'EEE dd MMM', { locale: it }), d.detail, d.type.toUpperCase()]),
          theme: 'striped',
          headStyles: { fillColor: [51, 65, 85] }
        });
      });
      doc.save(`report_${startDate}_${endDate}.pdf`);
    }
    onClose();
  };

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200]" />
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white rounded-3xl shadow-2xl z-[201] overflow-hidden" >
        <div className="p-8 bg-slate-900 text-white flex items-center justify-between">
          <div><h3 className="text-2xl font-bold">Esporta Report</h3><p className="text-slate-400 text-sm">Download PDF o CSV</p></div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X /></button>
        </div>
        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><label className="text-xs font-bold text-slate-500">Inizio</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full p-3 border border-slate-200 rounded-xl outline-none" /></div>
            <div className="space-y-2"><label className="text-xs font-bold text-slate-500">Fine</label><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full p-3 border border-slate-200 rounded-xl outline-none" /></div>
          </div>
          <div className="space-y-2"><label className="text-xs font-bold text-slate-500">Dipendente</label><select value={selectedEmpId} onChange={e => setSelectedEmpId(e.target.value)} className="w-full p-3 border border-slate-200 rounded-xl outline-none bg-white">{employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}<option value="all">Tutti</option></select></div>
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => setFormatType('pdf')} className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${formatType === 'pdf' ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100'}`}><FileText size={24} /><span className="font-bold text-xs">PDF</span></button>
            <button onClick={() => setFormatType('csv')} className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${formatType === 'csv' ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100'}`}><Download size={24} /><span className="font-bold text-xs">CSV</span></button>
          </div>
        </div>
        <div className="p-8 bg-slate-50 flex gap-3"><button onClick={generateReport} className="flex-1 bg-primary text-white py-4 rounded-2xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2"><Download size={20} />Scarica</button></div>
      </motion.div>
    </>
  );
}
