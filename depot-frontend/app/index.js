import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { ActionButtons } from '../components/action_buttons';
import { PortfolioHeader } from '../components/portfolio_header';
import { StockCard } from '../components/stock_card';
import { StockApi } from '../services/stock_api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // Neuer State für den Spinner

const fetchPortfolio = async () => {
  try {
    // 1. Optional: Erst die Preise im Backend aktualisieren (Yahoo Finance Sync)
    // Das stellt sicher, dass 'json' danach die allerneuesten Kurse enthält.
    try {
      await StockApi.syncPrices(); 
    } catch (syncError) {
      console.warn("Preis-Sync fehlgeschlagen, lade alte Daten:", syncError);
      // Wir machen trotzdem weiter, um zumindest die alten Daten zu zeigen
    }
    // 2. Die aktuellen (und frisch synchronisierten) Daten laden
    const json = await StockApi.fetchSummary();
    setData(json);

  } catch (error) {
    console.error("Fehler beim Portfolio-Update:", error);
    Alert.alert("Fehler", "Daten konnten nicht geladen werden.");
  } finally {
    setLoading(false);
    setRefreshing(false); // Spinner verschwindet in jedem Fall
  }
};

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchPortfolio();
  };

  useEffect(() => {
    fetchPortfolio();
  }, []);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
        <FlatList
        data={data?.details}
        keyExtractor={(item) => item.symbol}
        // Nur noch der PortfolioHeader im Header
        ListHeaderComponent={<PortfolioHeader totalValue={data?.total_value_eur} />}
        renderItem={({ item }) => <StockCard item={item} />}
        refreshing={refreshing}
        onRefresh={handleManualRefresh}
        // Padding unten hinzufügen, damit die Liste über der Bar endet
        contentContainerStyle={{ paddingBottom: 100 }} 
        />
        
        {/* Die Buttons sitzen jetzt hier, außerhalb der Liste */}
        <ActionButtons />
    </View>
  );
}