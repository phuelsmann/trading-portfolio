import { API_URL } from '../constants/api';

export const StockApi = {
  // Holt die gesamte Depot-Übersicht
  fetchSummary: async () => {
    try {
      const response = await fetch(`${API_URL}/portfolio/summary`);
      if (!response.ok) throw new Error('Fehler beim Laden des Portfolios');
      return await response.json();
    } catch (error) {
      console.error("API Error (fetchSummary):", error);
      throw error;
    }
  },

  // Triggert den Yahoo-Finance-Sync im Backend
  syncPrices: async () => {
    try {
      const response = await fetch(`${API_URL}/stocks/sync`, { method: 'POST' });
      return await response.json();
    } catch (error) {
      console.error("API Error (syncPrices):", error);
      throw error;
    }
  },

  // Suchfunktion für Aktien (Yahoo Finance über Backend)
  searchStocks: async (query) => {
    try {
      const response = await fetch(`${API_URL}/search/${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error('Fehler bei der Suche');
      return await response.json();
    } catch (error) {
      console.error("API Error (searchStocks):", error);
      throw error;
    }
  },

  // Holt Dividenden-Details für ein Symbol
  fetchDividends: async (symbol) => {
    try {
      const response = await fetch(`${API_URL}/stocks/${symbol}/dividends`);
      if (!response.ok) throw new Error('Dividenden-Daten nicht verfügbar');
      return await response.json();
    } catch (error) {
      console.error(`API Error (fetchDividends for ${symbol}):`, error);
      throw error;
    }
  },

  addTransaction: async (transactionData) => {
    const response = await fetch(`${API_URL}/transaction/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transactionData),
    });
    return await response.json();
  },

  addSavingPlan: async (planData) => {
    const response = await fetch(`${API_URL}/saving-plan/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(planData),
    });
    return await response.json();
  },

  fetchHistory: async (symbol) => {
  try {
    const response = await fetch(`${API_URL}/stocks/${symbol}/history`);
    if (!response.ok) throw new Error('Historie nicht verfügbar');
    return await response.json();
  } catch (error) {
    console.error("API Error (fetchHistory):", error);
    throw error;
  }
  },

  fetchStockInfo: async (symbol) => {
  try {
    const response = await fetch(`${API_URL}/portfolio/info/${symbol}`);
    if (!response.ok) throw new Error('Info nicht verfügbar');
    return await response.json();
  } catch (error) {
    console.error("API Error (fetchStockInfo):", error);
    throw error;
  }
},

  // In stock_api.js hinzufügen:
  fetchRawData: async (symbol) => {
  try {
    const response = await fetch(`${API_URL}/portfolio/fetch/${symbol}`);
    if (!response.ok) throw new Error('API Daten konnten nicht geladen werden');
    return await response.json();
    } catch (error) {
    console.error("API Error (fetchRawData):", error);
    throw error;
  }
  },

};