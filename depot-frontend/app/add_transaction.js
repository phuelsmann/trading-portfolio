import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Modal, ActivityIndicator } from 'react-native';
import { StockApi } from '../services/stock_api';

export default function AddTransaction() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [symbol, setSymbol] = useState('');
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  
  // States für das Review-Modal
  const [showReview, setShowReview] = useState(false);
  const [isFetchingInfo, setIsFetchingInfo] = useState(false);
  const [editableInfo, setEditableInfo] = useState({
    name: '',
    isin: '',
    ter: '0'
  });

  const router = useRouter();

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

  const selectStock = (item) => {
    setSymbol(item.symbol);
    setQuery(`${item.shortname} (${item.symbol})`);
    setResults([]);
  };

  // Schritt 1: API Daten laden und Modal öffnen
  const prepareReview = async () => {
    if (!symbol || !amount || !price) {
      Alert.alert("Fehler", "Bitte alle Felder ausfüllen");
      return;
    }

    setIsFetchingInfo(true);
    try {
      const info = await StockApi.fetchRawData(symbol);
      setEditableInfo({
        name: info.name || symbol,
        isin: info.isin && info.isin !== 'N/A' ? info.isin : '',
        ter: info.ter ? info.ter.toString() : '0'
      });
      setShowReview(true);
    } catch (e) {
      // Fallback falls Info-API scheitert
      setEditableInfo({ name: symbol, isin: '', ter: '0' });
      setShowReview(true);
    } finally {
      setIsFetchingInfo(false);
    }
  };

  // Schritt 2: Finale Daten an das Backend senden
  const finalSave = async () => {
    try {
      await StockApi.addTransaction({
        symbol: symbol.toUpperCase(),
        shares: parseFloat(amount.replace(',', '.')),
        price_per_share: parseFloat(price.replace(',', '.')),
        transaction_type: "buy",
        // Diese Felder müssen im Backend-Modell vorhanden sein/akzeptiert werden:
        manual_name: editableInfo.name,
        manual_isin: editableInfo.isin,
        manual_ter: parseFloat(editableInfo.ter.replace(',', '.'))
      });
      
      setShowReview(false);
      Alert.alert("Erfolg", "Transaktion gespeichert");
      router.back();
    } catch (error) {
      Alert.alert("Fehler", "Speichern fehlgeschlagen");
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Aktie suchen</Text>
      <TextInput 
        style={styles.input} 
        value={query} 
        onChangeText={handleSearch} 
        placeholder="Name oder Symbol" 
        autoCapitalize="none"
      />

      {results.length > 0 && (
        <View style={styles.resultsContainer}>
          {results.map((item) => (
            <Pressable key={item.symbol} style={styles.resultItem} onPress={() => selectStock(item)}>
              <Text style={styles.resultText}>{item.shortname}</Text>
              <Text style={styles.resultSymbol}>{item.symbol} • {item.exch}</Text>
            </Pressable>
          ))}
        </View>
      )}
      
      <Text style={styles.label}>Anzahl Anteile</Text>
      <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="1.0" />

      <Text style={styles.label}>Preis pro Aktie (€)</Text>
      <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="150.00" />
      
      <Pressable style={styles.saveButton} onPress={prepareReview} disabled={isFetchingInfo}>
        {isFetchingInfo ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Überprüfen & Speichern</Text>}
      </Pressable>

      {/* --- REVIEW MODAL --- */}
      <Modal visible={showReview} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Stammdaten ergänzen</Text>
            <Text style={styles.modalSub}>Diese Daten werden in deiner Stock-Tabelle gespeichert.</Text>

            <Text style={styles.miniLabel}>Anzeigename</Text>
            <TextInput 
              style={styles.modalInput} 
              value={editableInfo.name} 
              onChangeText={(t) => setEditableInfo({...editableInfo, name: t})} 
            />

            <Text style={styles.miniLabel}>ISIN</Text>
            <TextInput 
              style={styles.modalInput} 
              value={editableInfo.isin} 
              onChangeText={(t) => setEditableInfo({...editableInfo, isin: t})} 
              placeholder="z.B. US0378331005"
            />

            <Text style={styles.miniLabel}>TER (%) - Nur für ETFs wichtig</Text>
            <TextInput 
              style={styles.modalInput} 
              value={editableInfo.ter} 
              onChangeText={(t) => setEditableInfo({...editableInfo, ter: t})} 
              keyboardType="decimal-pad"
            />

            <View style={styles.modalButtons}>
              <Pressable style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setShowReview(false)}>
                <Text style={styles.cancelBtnText}>Abbrechen</Text>
              </Pressable>
              <Pressable style={[styles.modalBtn, styles.confirmBtn]} onPress={finalSave}>
                <Text style={styles.confirmBtnText}>Speichern</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
  saveButton: { backgroundColor: '#007AFF', padding: 16, borderRadius: 8, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  
  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 5 },
  modalSub: { fontSize: 13, color: '#666', marginBottom: 20 },
  miniLabel: { fontSize: 12, color: '#888', marginBottom: 4, textTransform: 'uppercase' },
  modalInput: { borderWidth: 1, borderColor: '#eee', backgroundColor: '#f9f9f9', padding: 12, borderRadius: 8, marginBottom: 15, fontSize: 16 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  modalBtn: { flex: 0.48, padding: 14, borderRadius: 8, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#f1f1f1' },
  cancelBtnText: { color: '#333', fontWeight: '600' },
  confirmBtn: { backgroundColor: '#28a745' },
  confirmBtnText: { color: '#fff', fontWeight: 'bold' }
});