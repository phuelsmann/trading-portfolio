import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, Text, Dimensions, ActivityIndicator, StyleSheet, ScrollView } from 'react-native';
import { LineChart } from "react-native-chart-kit";
import { StockApi } from '../services/stock_api';

export default function StockDetails() {
  const { symbol } = useLocalSearchParams();
  const [data, setData] = useState(null);
  const [extraInfo, setExtraInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAllData() {
      try {
        const [historyRes, infoRes] = await Promise.all([
          StockApi.fetchHistory(symbol),
          StockApi.fetchStockInfo(symbol)
        ]);
        setData(historyRes);
        setExtraInfo(infoRes);
      } catch (e) {
        console.error("Fehler beim Laden:", e);
      } finally {
        setLoading(false);
      }
    }
    loadAllData();
  }, [symbol]);

  // Hilfsfunktion für das Intervall-Mapping
  const getIntervalText = (val) => {
    const mapping = { 1: 'Jährlich', 2: 'Halbjährlich', 4: 'Quartalsweise', 12: 'Monatlich' };
    return mapping[val] || `Alle ${val} Monate`;
  };

  if (loading) return <ActivityIndicator size="large" style={{ flex: 1, marginTop: 50 }} />;

  const hasHistory = data && data.history && data.history.length > 0;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{symbol} Analyse</Text>
  
      <View style={styles.statsContainer}>
        {/* Sektion 1: Performance */}
        <View style={styles.statRow}>
          <View>
            <Text style={styles.label}>Ø Kaufpreis</Text>
            <Text style={styles.value}>{data?.avg_buy_price.toFixed(2)} €</Text>
          </View>
          <View style={styles.rightAlign}>
            <Text style={styles.label}>Performance</Text>
            <Text style={[styles.value, { color: data?.performance_percent >= 0 ? '#28a745' : '#dc3545' }]}>
              {data?.performance_percent >= 0 ? '+' : ''}{data?.performance_percent.toFixed(2)}%
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Sektion 2: Dividenden-Details */}
        <View style={styles.statRow}>
          <View>
            <Text style={styles.label}>Div. Rendite</Text>
            <Text style={[styles.value, { color: '#28a745' }]}>
              {extraInfo?.dividend_yield ? `${extraInfo.dividend_yield.toFixed(2)}%` : '0.00%'}
            </Text>
          </View>
          <View style={styles.rightAlign}>
            <Text style={styles.label}>Letzte Div.</Text>
            <Text style={styles.value}>{extraInfo?.last_dividend?.toFixed(2) || '0.00'} €</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Sektion 3: Termine & Kosten */}
        <View style={styles.statRow}>
          <View>
            <Text style={styles.label}>Nächster Termin</Text>
            <Text style={[styles.value, { color: '#007AFF' }]}>{extraInfo?.next_date || 'N/A'}</Text>
          </View>
          <View style={styles.rightAlign}>
            <Text style={styles.label}>Intervall</Text>
            <Text style={styles.value}>{extraInfo?.interval ? getIntervalText(extraInfo.interval) : 'N/A'}</Text>
          </View>
        </View>

        {/* TER nur anzeigen, wenn es kein ETF ist (Wert > 0) */}
        {extraInfo?.ter > 0 && (
          <>
            <View style={styles.divider} />
            <View style={styles.statRow}>
              <View>
                <Text style={styles.label}>TER Kosten (p.a.)</Text>
                <Text style={styles.value}>{extraInfo.ter.toFixed(2)}%</Text>
              </View>
            </View>
          </>
        )}
      </View>

      {hasHistory && (
        <LineChart
          data={{
            labels: data.history.map(h => h.date).filter((_, i) => i % 5 === 0),
            datasets: [
              { data: data.history.map(h => h.price), strokeWidth: 3 },
              { data: data.history.map(() => data.avg_buy_price), withDots: false, color: () => 'orange' }
            ],
            legend: ["Kurs", "Ø Kauf"]
          }}
          width={Dimensions.get("window").width - 40}
          height={220}
          chartConfig={{
            backgroundColor: "#fff",
            backgroundGradientFrom: "#fff",
            backgroundGradientTo: "#fff",
            decimalPlaces: 2,
            color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
            labelColor: () => '#666',
          }}
          bezier
          style={styles.chart}
        />
      )}
      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 20, color: '#1a1a1a' },
  statsContainer: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#eee'
  },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 12 },
  label: { fontSize: 10, color: '#6c757d', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  value: { fontSize: 16, fontWeight: '700', color: '#212529' },
  rightAlign: { alignItems: 'flex-end' },
  chart: { borderRadius: 16, marginTop: 10 }
});