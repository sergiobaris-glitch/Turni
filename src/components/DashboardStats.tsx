import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ReTooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { it } from 'date-fns/locale';
import { BarChart3, PieChart as PieIcon } from 'lucide-react';
import { Employee, Shift } from '../types';

interface DashboardStatsProps {
  shifts: Shift[];
  employees: Employee[];
  currentDate: Date;
}

export function DashboardStats({ shifts, employees, currentDate }: DashboardStatsProps) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);

  const monthShifts = shifts.filter(s => {
    const d = new Date(s.date);
    return d >= monthStart && d <= monthEnd;
  });

  const typeMap = monthShifts.reduce((acc: any, s) => {
    const type = s.type || 'Standard';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const typeData = Object.keys(typeMap).map(name => ({ name, value: typeMap[name] }));

  const employeeHours = monthShifts.reduce((acc: any, s) => {
    const [h1, m1] = s.startTime.split(':').map(Number);
    const [h2, m2] = s.endTime.split(':').map(Number);
    const duration = (h2 + m2/60) - (h1 + m1/60);
    const empName = employees.find(e => e.id === s.employeeId)?.name || 'Sconosciuto';
    acc[empName] = (acc[empName] || 0) + duration;
    return acc;
  }, {});

  const employeeData = Object.keys(employeeHours).map(name => ({ 
    name, 
    ore: parseFloat(employeeHours[name].toFixed(1)) 
  })).sort((a, b) => b.ore - a.ore);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-3xl font-bold text-slate-900">Analisi Turni</h2>
        <p className="text-slate-500">Panoramica del carico di lavoro per {format(currentDate, 'MMMM yyyy', { locale: it })}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <BarChart3 size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Ore per Dipendente</h3>
              <p className="text-xs text-slate-500">Totale ore lavorate nel mese</p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={employeeData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  width={100}
                  tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
                />
                <ReTooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="ore" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={24}>
                  {employeeData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <PieIcon size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Distribuzione Turni</h3>
              <p className="text-xs text-slate-500">Suddivisione per tipologia</p>
            </div>
          </div>
          <div className="h-80 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeData}
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {typeData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                  ))}
                </Pie>
                <ReTooltip 
                   contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
