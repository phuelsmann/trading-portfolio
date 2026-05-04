import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StockApi } from '../services/stock_api';

export default function AddSavingPlan() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [symbol, setSymbol] = useState('');
  const [amount, setAmount] = useState('');
  
  // NEUE dynamische Felder
  const [interval, setInterval] = useState('monthly'); // Standardwert
  const [executionDay, setExecutionDay] = useState('1'); // Standardwert

  const router = useRouter();

  const handleSearch = async (text) => {
    setQuery(text);
    if (text.length > 2) {
      try {
        const data = await StockApi.searchStocks(text);
        setResults(data);
      } catch (e) { console.error(e); }
    } else { setResults([]); }
  };

  const selectStock = (item) => {
    const displayName = item.name || item.shortname || item.symbol;
    setSymbol(item.symbol); 
    setQuery(`${displayName} (${item.symbol})`); 
    setResults([]);
  };

  const handleSave = async () => {
    if (!symbol || !amount || !interval || !executionDay) {
      Alert.alert("Fehler", "Bitte alle Felder ausfüllen");
      return;
    }

    try {
      await StockApi.addSavingPlan({
        symbol: symbol.toUpperCase(),
        amount_eur: parseFloat(amount.replace(',', '.')),
        interval: interval.toLowerCase(), // z.B. "monthly" oder "quarterly"
        execution_day: parseInt(executionDay) // Muss eine Zahl sein
      });
      Alert.alert("Erfolg", "Sparplan aktiv");
      router.back();
    } catch (error) {
      Alert.alert("Fehler", "Speichern fehlgeschlagen. Prüfe deine Eingaben.");
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Aktie suchen</Text>
      <TextInput 
        style={styles.input} 
        value={query} 
        onChangeText={handleSearch} 
        placeholder="Name oder ISIN..." 
      />

      {results.length > 0 && (
        <View style={styles.resultsContainer}>
          {results.map((item) => (
            <Pressable key={item.symbol} style={styles.resultItem} onPress={() => selectStock(item)}>
              <Text style={styles.resultText}>{item.name || item.shortname}</Text>
              <Text style={styles.resultSymbol}>{item.symbol}</Text>
            </Pressable>
          ))}
        </View>
      )}
      
      <Text style={styles.label}>Monatliche Rate (€)</Text>
      <TextInput 
        style={styles.input} 
        value={amount} 
        onChangeText={setAmount} 
        keyboardType="decimal-pad" 
        placeholder="50.00" 
      />

      {/* DYNAMISCHES INTERVALL */}
      <Text style={styles.label}>Intervall (z.B. monthly, quarterly)</Text>
      <TextInput 
        style={styles.input} 
        value={interval} 
        onChangeText={setInterval} 
        placeholder="monthly"
        autoCapitalize="none"
      />

      {/* DYNAMISCHER AUSFÜHRUNGSTAG */}
      <Text style={styles.label}>Ausführungstag (1-28)</Text>
      <TextInput 
        style={styles.input} 
        value={executionDay} 
        onChangeText={setExecutionDay} 
        keyboardType="number-pad" 
        placeholder="1" 
      />
      
      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>Sparplan erstellen</Text>
      </Pressable>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 8, color: '#333' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 20, fontSize: 16 },
  resultsContainer: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginTop: -15, marginBottom: 20 },
  resultItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  resultText: { fontSize: 15, fontWeight: '600' },
  resultSymbol: { fontSize: 12, color: '#666' },
  saveButton: { backgroundColor: 'green', padding: 16, borderRadius: 8, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});