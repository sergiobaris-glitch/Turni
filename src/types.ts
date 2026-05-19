import React from 'react';

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  preferredDays?: number[];
}

export interface Shift {
  id: string;
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  type?: string;
}

export interface AppSettings {
  maxHoursPerShift: number;
  restBetweenShifts: number;
  minStaffPerShift: number;
  customPrompt: string;
}
