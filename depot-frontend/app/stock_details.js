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
        // Wir nutzen den vereinheitlichten fetchStockInfo Call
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

  const getIntervalText = (val) => {
    if (!val) return 'N/A';
    const mapping = { 1: 'Jährlich', 2: 'Halbjährlich', 4: 'Quartalsweise', 12: 'Monatlich' };
    return mapping[val] || `Alle ${val} Monate`;
  };

  if (loading) return <ActivityIndicator size="large" color="#007AFF" style={{ flex: 1, marginTop: 50 }} />;

  const hasHistory = data && data.history && data.history.length > 0;
  // Fallback auf currentPrice vom Backend-Vorschau-Call
  const currentPrice = extraInfo?.current_price || (hasHistory ? data.history[data.history.length - 1].price : 0);

  const renderTargetSlider = () => {
    // Mapping: Backend liefert "target_prices", Frontend nutzt sie hier
    if (!extraInfo?.target_prices?.mean) return null;
    const { low, mean, high } = extraInfo.target_prices;
    
    const range = high - low;
    const progress = range > 0 ? ((currentPrice - low) / range) * 100 : 50;
    const dotPos = Math.min(Math.max(progress, 0), 100);

    return (
      <View style={styles.targetWrapper}>
        <Text style={styles.label}>Analysten-Kursziele</Text>
        <View style={styles.sliderTrack}>
          <View style={[styles.sliderDot, { left: `${dotPos}%` }]} />
        </View>
        <View style={styles.targetInfoRow}>
          <Text style={styles.tinyLabel}>Low: {low?.toFixed(0)}€</Text>
          <Text style={[styles.tinyLabel, { fontWeight: '700', color: '#007AFF' }]}>Ø {mean?.toFixed(0)}€</Text>
          <Text style={styles.tinyLabel}>High: {high?.toFixed(0)}€</Text>
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>{symbol}</Text>
          <Text style={styles.priceTag}>{currentPrice.toFixed(2)} €</Text>
        </View>
        <Text style={styles.companyName} numberOfLines={1}>{extraInfo?.name}</Text>
        <Text style={styles.isin}>ISIN: {extraInfo?.isin || 'N/A'}</Text>
      </View>
  
      <View style={styles.statsContainer}>
        {/* Sektion 1: Performance & Kaufpreis */}
        <View style={styles.statRow}>
          <View>
            <Text style={styles.label}>Ø Kaufpreis</Text>
            <Text style={styles.value}>{data?.avg_buy_price?.toFixed(2) || '0.00'} €</Text>
          </View>
          <View style={styles.rightAlign}>
            <Text style={styles.label}>Performance</Text>
            <Text style={[styles.value, { color: (data?.performance_percent || 0) >= 0 ? '#28a745' : '#dc3545' }]}>
              {(data?.performance_percent || 0) >= 0 ? '+' : ''}{data?.performance_percent?.toFixed(2) || '0.00'}%
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Sektion 2: KGV & EK-Quote */}
        <View style={styles.statRow}>
          <View>
            <Text style={styles.label}>KGV (Forward)</Text>
            <Text style={styles.value}>{extraInfo?.pe_ratio ? extraInfo.pe_ratio.toFixed(2) : 'N/A'}</Text>
          </View>
          <View style={styles.rightAlign}>
            <Text style={styles.label}>EK-Quote</Text>
            <Text style={styles.value}>{extraInfo?.equity_ratio ? `${extraInfo.equity_ratio.toFixed(2)}%` : 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Sektion 3: Dividenden & Empfehlung */}
        <View style={styles.statRow}>
          <View>
            <Text style={styles.label}>Div. Rendite</Text>
            <Text style={[styles.value, { color: '#28a745' }]}>
              {extraInfo?.dividend_yield ? `${extraInfo.dividend_yield.toFixed(2)}%` : '0.00%'}
            </Text>
          </View>
          <View style={styles.rightAlign}>
            <Text style={styles.label}>Empfehlung</Text>
            <Text style={[styles.value, { color: '#6f42c1' }]}>{extraInfo?.recommendation || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Sektion 4: Termine & TER */}
        <View style={styles.statRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Ex-Datum / Intervall</Text>
            <Text style={styles.subValue}>
              {extraInfo?.next_ex_date || 'N/A'} ({getIntervalText(extraInfo?.dividend_interval)})
            </Text>
          </View>

          {extraInfo?.ter > 0 && (
            <View style={styles.rightAlign}>
              <Text style={styles.label}>TER</Text>
              <Text style={styles.subValue}>
                {parseFloat(extraInfo.ter).toFixed(2)}%
              </Text>
            </View>
          )}
        </View>

        {renderTargetSlider()}
      </View>

      {hasHistory && (
        <View>
            <Text style={[styles.label, { marginBottom: 10, marginLeft: 5 }]}>Kursverlauf & Ø Kauf</Text>
            <LineChart
            data={{
                labels: data.history.map(h => h.date).filter((_, i) => i % 5 === 0),
                datasets: [
                { data: data.history.map(h => h.price), strokeWidth: 3, color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})` },
                { data: data.history.map(() => data.avg_buy_price), withDots: false, color: () => 'rgba(255, 165, 0, 0.6)', strokeDashArray: [5, 5] }
                ],
                legend: ["Kurs", "Ø Kauf"]
            }}
            width={Dimensions.get("window").width - 60}
            height={220}
            yLabelsOffset={25} 
            chartConfig={{
                backgroundColor: "#fff",
                backgroundGradientFrom: "#fff",
                backgroundGradientTo: "#fff",
                decimalPlaces: 2,
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                labelColor: () => '#666',
                propsForDots: { r: "4" },
                propsForVerticalLabels: {
                    fontSize: 10,
                },
                propsForHorizontalLabels: {
                    fontSize: 10,
           }
            }}
            bezier
            style={styles.chart}
            />
        </View>
      )}
      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  header: { marginBottom: 20 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#1a1a1a' },
  priceTag: { fontSize: 24, fontWeight: '600', color: '#007AFF' },
  companyName: { fontSize: 16, color: '#666', marginTop: 2 },
  isin: { fontSize: 12, color: '#999', fontFamily: 'monospace', marginTop: 4 },
  statsContainer: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 20,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#efefef',
  },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  divider: { height: 1, backgroundColor: '#ececec', marginVertical: 12 },
  label: { fontSize: 10, color: '#888', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  value: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  subValue: { fontSize: 14, fontWeight: '600', color: '#333' },
  rightAlign: { alignItems: 'flex-end' },
  chart: { borderRadius: 16, marginTop: 10, marginLeft: -15 },
  targetWrapper: { marginTop: 15 },
  sliderTrack: { height: 6, backgroundColor: '#e0e0e0', borderRadius: 3, marginTop: 8, position: 'relative' },
  sliderDot: { 
    position: 'absolute', 
    top: -4, 
    width: 14, 
    height: 14, 
    borderRadius: 7, 
    backgroundColor: '#007AFF',
    borderWidth: 2,
    borderColor: '#fff'
  },
  targetInfoRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  tinyLabel: { fontSize: 10, color: '#999' }
});