export type Currency = 'CUP' | 'USD';
export type TransactionType = 'INCOME' | 'EXPENSE';

export interface Transaction {
  id: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  note: string;
  date: string; // ISO string
  accountId: string; // 'cash' | 'digital'
  balanceBefore?: number;
}

export interface Balance {
  CUP: number;
  USD: number;
}

export type ViewState = 'DASHBOARD' | 'HISTORY' | 'NEW_TRANSACTION' | 'CLOSING' | 'SETTINGS';

export interface DailySummary {
  date: string;
  incomeCUP: number;
  expenseCUP: number;
  incomeUSD: number;
  expenseUSD: number;
  countCUP: number;
  countUSD: number;
  openingTime: string | null;
  closingTime: string | null;
}

export interface Account {
  id: string;
  name: string;
  type: 'CASH' | 'DIGITAL';
}

export type UserRole = 'ADMIN' | 'MANAGER' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

// Database representation of a transaction
export interface TransactionDB {
  id: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  note: string;
  date: string;
  account_id: string;
  created_by: string;
  created_at: string;
}