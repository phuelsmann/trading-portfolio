import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View, Alert, Text } from 'react-native';
import { ActionButtons } from '../components/action_buttons';
import { PortfolioHeader } from '../components/portfolio_header';
import { StockCard } from '../components/stock_card';
import { StockApi } from '../services/stock_api';

export default function Dashboard() {
  const [data, setData] = useState([]); 
  const [totalValue, setTotalValue] = useState(0); // State für den Backend-Gesamtwert
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSummary = async () => {
    try {
      // 1. Preise im Backend aktualisieren (optional)
      if (typeof StockApi.syncPrices === 'function') {
        try {
          await StockApi.syncPrices();
        } catch (syncError) {
          console.warn("Preis-Sync fehlgeschlagen:", syncError);
        }
      }

      // 2. Daten laden
      const json = await StockApi.fetchSummary();
      
      // Mapping basierend auf deinem JSON-Beispiel:
      // Wir erwarten { "total_value_eur": ..., "details": [...] }
      if (json && json.details) {
        setData(json.details);
        setTotalValue(json.total_value_eur || 0);
      } else if (Array.isArray(json)) {
        // Fallback, falls das Backend nur das Array schickt
        setData(json);
        // Nur im Notfall selbst rechnen:
        const fallbackTotal = json.reduce((sum, item) => sum + ((item.shares || 0) * (item.price || 0)), 0);
        setTotalValue(fallbackTotal);
      }

    } catch (error) {
      console.error("Fehler beim Portfolio-Update:", error);
      Alert.alert("Fehler", "Daten konnten nicht geladen werden.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchSummary();
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  if (loading) return <ActivityIndicator size="large" style={{ flex: 1, color: '#007AFF', marginTop: 50 }} />;

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <FlatList
        data={data} 
        keyExtractor={(item) => item.symbol}
        // Wir nutzen hier den totalValue aus dem State (vom Backend geliefert)
        ListHeaderComponent={<PortfolioHeader totalValue={totalValue} />}
        renderItem={({ item }) => <StockCard item={item} />}
        refreshing={refreshing}
        onRefresh={handleManualRefresh}
        contentContainerStyle={{ paddingBottom: 100 }} 
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text style={{ color: '#999' }}>Noch keine Aktien im Depot.</Text>
          </View>
        }
      />
      
      <ActionButtons />
    </View>
  );
}