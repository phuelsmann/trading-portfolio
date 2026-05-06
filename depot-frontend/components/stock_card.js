import { StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

export const StockCard = ({ item }) => {
  const router = useRouter();

  // Sicherheitsprüfung: Falls item nicht definiert ist
  if (!item) return null;

  const handlePress = () => {
    router.push({
      pathname: "/stock_details", 
      params: { symbol: item.symbol }
    });
  };

  // Berechnung & Mapping der Felder
  // Beachte: Dein Backend liefert jetzt 'current_price' statt 'price'
  const shares = item.shares || 0;
  const currentPrice = item.price || 0;
  
  // Falls das Backend 'value_eur' nicht mitschickt, berechnen wir es hier live
  const totalValue = item.value_eur || (shares * currentPrice);

  return (
    <Pressable 
      onPress={handlePress} 
      style={({ pressed }) => [
        styles.stockCard,
        { opacity: pressed ? 0.7 : 1 }
      ]}
    >
      <View>
        <Text style={styles.symbol}>{item.symbol}</Text>
        <Text style={styles.shares}>{shares.toFixed(4)} shares</Text>
      </View>
      
      <View style={styles.rightAlign}>
        {/* Nutzt den berechneten Gesamtwert der Position */}
        <Text style={styles.price}>{totalValue.toFixed(2)} €</Text>
        
        {/* Nutzt current_price statt price */}
        <Text style={styles.marketPrice}>{currentPrice.toFixed(2)} € / share</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  stockCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginTop: 10,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  symbol: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  shares: { fontSize: 14, color: '#6c757d', marginTop: 2 },
  rightAlign: { alignItems: 'flex-end' },
  price: { fontSize: 18, fontWeight: '700', color: '#007AFF' }, // Blau für den Preiswert
  marketPrice: { fontSize: 12, color: '#adb5bd', marginTop: 2 }
});