import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, Text, Dimensions, ActivityIndicator, StyleSheet } from 'react-native';
import { LineChart } from "react-native-chart-kit";
import { StockApi } from '../services/stock_api';

export default function StockDetails() {
  const { symbol } = useLocalSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const result = await StockApi.fetchHistory(symbol);
        setData(result);
      } catch (e) {
        console.error("Fehler beim Laden der Historie:", e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [symbol]);

  if (loading) return <ActivityIndicator size="large" style={{ flex: 1 }} />;

  const hasHistory = data && data.history && data.history.length > 0;

  const chartData = hasHistory ? {
    labels: data.history.map(h => h.date).filter((_, i) => i % 5 === 0),
    datasets: [
      {
        // Linie 1: Kursverlauf - Farbe ändert sich je nach Performance
        data: data.history.map(h => h.price),
        color: (opacity = 1) => data.performance_percent >= 0 
            ? `rgba(40, 167, 69, ${opacity})`  // Grün
            : `rgba(220, 53, 69, ${opacity})`, // Rot
        strokeWidth: 3
      },
      {
        // Linie 2: Durchschnittlicher Kaufpreis (konstante orange Linie)
        data: data.history.map(() => data.avg_buy_price),
        color: (opacity = 1) => `rgba(255, 165, 0, ${opacity})`, 
        strokeWidth: 2,
        withDots: false,
      }
    ],
    legend: ["Kurs", "Ø Kaufpreis"] 
  } : null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{symbol} Analyse</Text>
  
      {data && (
        <View style={styles.statsContainer}>
          <View>
            <Text style={styles.label}>Ø Kaufpreis</Text>
            <Text style={styles.value}>{data.avg_buy_price.toFixed(2)} €</Text>
          </View>
          
          <View style={styles.rightAlign}>
            <Text style={styles.label}>Performance</Text>
            <Text style={[
              styles.value, 
              { color: data.performance_percent >= 0 ? '#28a745' : '#dc3545' }
            ]}>
              {data.performance_percent >= 0 ? '+' : ''}
              {data.performance_percent.toFixed(2)}%
            </Text>
          </View>
        </View>
      )}

      {hasHistory ? (
        <LineChart
          data={chartData}
          width={Dimensions.get("window").width - 40}
          height={280}
          chartConfig={{
            backgroundColor: "#fff",
            backgroundGradientFrom: "#fff",
            backgroundGradientTo: "#fff",
            decimalPlaces: 2,
            color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(100, 100, 100, ${opacity})`,
            propsForDots: { 
                r: "4", 
                strokeWidth: "1", 
                stroke: data.performance_percent >= 0 ? '#28a745' : '#dc3545' 
            }
          }}
          bezier
          style={styles.chart}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Noch keine Kursdaten für den Chart vorhanden.</Text>
          <Text style={styles.emptySubText}>Tippe auf "Refresh" auf der Hauptseite, um Kurse zu loggen.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 20, 
    backgroundColor: '#fff' 
  },
  title: { 
    fontSize: 28, 
    fontWeight: 'bold', 
    marginBottom: 20, 
    color: '#1a1a1a' 
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#eee'
  },
  label: { 
    fontSize: 12, 
    color: '#6c757d', 
    textTransform: 'uppercase', 
    letterSpacing: 1,
    marginBottom: 4 
  },
  value: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#212529' 
  },
  rightAlign: { 
    alignItems: 'flex-end' 
  },
  chart: { 
    marginVertical: 10, 
    borderRadius: 16,
    marginLeft: -10 // Gleicht Padding des Containers etwas aus für breiteren Chart
  },
  emptyContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 20 
  },
  emptyText: { 
    textAlign: 'center', 
    fontSize: 16, 
    fontWeight: '600', 
    color: '#666' 
  },
  emptySubText: { 
    textAlign: 'center', 
    fontSize: 14, 
    color: '#999', 
    marginTop: 10 
  }
});