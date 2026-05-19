import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  Settings as SettingsIcon,
  LayoutDashboard,
  Upload,
  Zap
} from 'lucide-react';
import { 
  collection, 
  onSnapshot
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType, auth, signInWithGoogle, logout } from './firebase';
import { Employee, Shift, AppSettings } from './types';
import { ShiftCalendar } from './components/ShiftCalendar';
import { EmployeeList } from './components/EmployeeList';
import { DashboardStats } from './components/DashboardStats';
import { ImportData } from './components/ImportData';
import { Settings } from './components/Settings';
import { LogOut } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'employees' | 'shifts' | 'upload' | 'settings' | 'stats'>('shifts');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    maxHoursPerShift: 8,
    restBetweenShifts: 11,
    minStaffPerShift: 1,
    customPrompt: ''
  });
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubEmp = onSnapshot(collection(db, 'employees'), (snapshot) => {
      setEmployees(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Employee)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'employees');
    });

    const unsubShifts = onSnapshot(collection(db, 'shifts'), (snapshot) => {
      setShifts(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Shift)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'shifts');
    });

    const unsubSettings = onSnapshot(collection(db, 'settings'), (snapshot) => {
      const global = snapshot.docs.find(d => d.id === 'global');
      if (global) setSettings(global.data() as AppSettings);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings');
    });

    return () => {
      unsubEmp();
      unsubShifts();
      unsubSettings();
    };
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-primary rounded-xl" />
          <div className="h-4 w-24 bg-slate-200 rounded" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md bg-white p-12 rounded-3xl shadow-xl shadow-slate-200 text-center">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-white mx-auto mb-8 shadow-lg shadow-primary/30">
            <Zap size={32} fill="white" />
          </div>
          <h1 className="text-3xl font-black mb-2 tracking-tight">Shiftly</h1>
          <p className="text-slate-500 mb-10 font-medium italic">Gestisci il tuo team in modo intelligente</p>
          
          <button 
            onClick={() => signInWithGoogle()}
            className="w-full flex items-center justify-center gap-3 bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5 bg-white rounded-full p-0.5" alt="" />
            Accedi con Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex font-sans text-slate-900">
      {/* Enhanced Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-200 flex flex-col sticky top-0 h-screen shadow-sm z-20">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/30">
              <Zap size={22} fill="white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">Shiftly</h1>
              <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Team Manager</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            <NavItem 
              icon={<Calendar size={20} />} 
              label="Calendario" 
              active={activeTab === 'shifts'} 
              onClick={() => setActiveTab('shifts')} 
            />
            <NavItem 
              icon={<LayoutDashboard size={20} />} 
              label="Statistiche" 
              active={activeTab === 'stats'} 
              onClick={() => setActiveTab('stats')} 
            />
            <div className="pt-6 pb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-4">Gestione</span>
            </div>
            <NavItem 
              icon={<Users size={20} />} 
              label="Membri Team" 
              active={activeTab === 'employees'} 
              onClick={() => setActiveTab('employees')} 
            />
            <NavItem 
              icon={<Upload size={20} />} 
              label="Importa File" 
              active={activeTab === 'upload'} 
              onClick={() => setActiveTab('upload')} 
            />
            <NavItem 
              icon={<SettingsIcon size={20} />} 
              label="Impostazioni" 
              active={activeTab === 'settings'} 
              onClick={() => setActiveTab('settings')} 
            />
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-slate-100">
          <div className="bg-slate-50 p-4 rounded-2xl flex items-center gap-4 group">
            <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}&background=3b82f6&color=fff`} alt="" className="w-10 h-10 rounded-xl border-2 border-white shadow-sm" />
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold truncate">{user.displayName || 'Utente'}</p>
              <button 
                onClick={() => logout()}
                className="text-[10px] font-bold text-slate-400 uppercase tracking-tight flex items-center gap-1 hover:text-red-500 transition-colors"
              >
                <LogOut size={10} /> Logout
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-12 custom-scrollbar bg-[#f8fafc]">
        <div className="max-w-7xl mx-auto">
          {activeTab === 'shifts' && (
            <ShiftCalendar 
              shifts={shifts} 
              employees={employees} 
              settings={settings}
              currentDate={currentDate}
              setCurrentDate={setCurrentDate}
            />
          )}
          {activeTab === 'stats' && (
            <DashboardStats shifts={shifts} employees={employees} currentDate={currentDate} />
          )}
          {activeTab === 'employees' && (
            <EmployeeList employees={employees} shifts={shifts} />
          )}
          {activeTab === 'upload' && (
            <ImportData employees={employees} />
          )}
          {activeTab === 'settings' && (
            <Settings settings={settings} />
          )}
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`
        w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-semibold text-sm
        ${active 
          ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
      `}
    >
      <span className={`${active ? 'text-primary' : 'text-slate-400'}`}>
        {icon}
      </span>
      {label}
    </button>
  );
}
