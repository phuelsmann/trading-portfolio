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
      const json = await StockApi.fetchSummary();
      setData(json);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false); // Spinner wieder verstecken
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