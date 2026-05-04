import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StockApi } from '../services/stock_api';

export default function AddTransaction() {
  const [query, setQuery] = useState('');      // Für das Suchfeld-Display
  const [results, setResults] = useState([]);  // Liste der Suchergebnisse
  const [symbol, setSymbol] = useState('');    // Das tatsächliche Ticker-Symbol
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const router = useRouter();

  // Suchlogik über die StockApi
  const handleSearch = async (text) => {
    setQuery(text);
    if (text.length > 2) {
      try {
        const data = await StockApi.searchStocks(text);
        setResults(data);
      } catch (e) {
        console.error("Suche fehlgeschlagen", e);
      }
    } else {
      setResults([]);
    }
  };

  // Wenn ein User auf ein Ergebnis klickt
  const selectStock = (item) => {
    setSymbol(item.symbol); // Speichert das technische Symbol (z.B. AAPL)
    setQuery(`${item.shortname} (${item.symbol})`); // Zeigt Name im Feld an
    setResults([]); // Schließt die Liste
  };

  const handleSave = async () => {
    // Validierung nutzt das gesetzte symbol
    if (!symbol || !amount || !price) {
      Alert.alert("Fehler", "Bitte wähle eine Aktie aus und fülle alle Felder aus");
      return;
    }

    try {
      await StockApi.addTransaction({
        symbol: symbol.toUpperCase(),
        shares: parseFloat(amount.replace(',', '.')),
        price_per_share: parseFloat(price.replace(',', '.')),
        transaction_type: "buy"
      });
      Alert.alert("Erfolg", "Transaktion gespeichert");
      router.back();
    } catch (error) {
      Alert.alert("Fehler", "Verbindung zum Server fehlgeschlagen");
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Aktie suchen (Name, ISIN oder Symbol)</Text>
      <TextInput 
        style={styles.input} 
        value={query} 
        onChangeText={handleSearch} 
        placeholder="z.B. Apple oder US0378331005" 
        autoCapitalize="none"
      />

      {/* Ergebnisliste als Dropdown-Ersatz */}
      {results.length > 0 && (
        <View style={styles.resultsContainer}>
          {results.map((item) => (
            <Pressable 
              key={item.symbol} 
              style={styles.resultItem} 
              onPress={() => selectStock(item)}
            >
              <Text style={styles.resultText}>{item.name}</Text>
              <Text style={styles.resultSymbol}>{item.symbol} • {item.exch}</Text>
            </Pressable>
          ))}
        </View>
      )}
      
      <Text style={styles.label}>Anzahl Anteile</Text>
      <TextInput 
        style={styles.input} 
        value={amount} 
        onChangeText={setAmount} 
        keyboardType="decimal-pad" 
        placeholder="1.0" 
      />

      <Text style={styles.label}>Preis pro Aktie (€)</Text>
      <TextInput 
        style={styles.input} 
        value={price} 
        onChangeText={setPrice} 
        keyboardType="decimal-pad" 
        placeholder="150.00" 
      />
      
      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>Kauf speichern</Text>
      </Pressable>

      {/* Abstand zum Ende des Screens */}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  resultsContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginTop: -15,
    marginBottom: 20,
    elevation: 3, // Schatten für Android
    shadowColor: '#000', // Schatten für iOS
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  resultItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  resultText: {
    fontSize: 15,
    fontWeight: '600',
  },
  resultSymbol: {
    fontSize: 12,
    color: '#666',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});