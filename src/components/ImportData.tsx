import React, { useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Employee } from '../types';
import { collection, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export function ImportData({ employees }: { employees: Employee[] }) {
  const [dragActive, setDragActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleFileUpload = async (file: File) => {
    setIsProcessing(true);
    setResult(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n');
      
      let count = 0;
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const [name, email, role] = line.split(',').map(s => s.trim());
        if (name && email) {
          try {
            await addDoc(collection(db, 'employees'), { name, email, role: role || 'Dipendente' });
            count++;
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, 'employees');
          }
        }
      }
      setIsProcessing(false);
      setResult({ success: true, message: `Importati correttamente ${count} dipendenti.` });
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-3xl animate-in zoom-in-95 duration-500">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-900">Importa Dati</h2>
        <p className="text-slate-500">Carica file CSV per popolare rapidamente il database</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div 
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => { e.preventDefault(); setDragActive(false); handleFileUpload(e.dataTransfer.files[0]); }}
            className={`
              relative border-2 border-dashed rounded-3xl p-12 transition-all flex flex-col items-center text-center gap-4
              ${dragActive ? 'border-primary bg-primary/5 scale-[1.02]' : 'border-slate-200 hover:border-slate-300'}
              ${isProcessing ? 'opacity-50 pointer-events-none' : ''}
            `}
          >
            <div className="w-20 h-20 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center">
              <Upload size={32} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">CSV Dipendenti</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-[200px]">Trascina qui il file o clicca per esplorare</p>
            </div>
            <input 
              type="file" 
              accept=".csv" 
              className="absolute inset-0 opacity-0 cursor-pointer" 
              onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])}
            />
          </div>

          {result && (
            <div className={`p-4 rounded-2xl flex items-center gap-3 ${result.success ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
              {result.success ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              <span className="font-medium">{result.message}</span>
            </div>
          )}
        </div>

        <div className="bg-slate-900 text-white rounded-3xl p-8 space-y-6">
          <div className="flex items-center gap-2 text-emerald-400">
            <FileSpreadsheet size={20} />
            <h4 className="font-bold uppercase tracking-widest text-xs">Formato Richiesto</h4>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Il file CSV deve contenere le seguenti colonne separate da virgola, senza spazi extra tra i valori:
          </p>
          <div className="bg-white/5 p-4 rounded-xl font-mono text-xs space-y-1">
            <p className="text-white/40 border-b border-white/10 pb-1 mb-2">nome,email,ruolo</p>
            <p>Mario Rossi,mario@example.com,Manager</p>
            <p>Luca Bianchi,luca@example.com,Standard</p>
          </div>
          <div className="pt-4">
             <button className="text-sm text-emerald-400 hover:underline font-medium">Scarica Template di Esempio</button>
          </div>
        </div>
      </div>
    </div>
  );
}
