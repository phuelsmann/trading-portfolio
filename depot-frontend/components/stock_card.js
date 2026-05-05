import { StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

export const StockCard = ({ item }) => {
  const router = useRouter();

  const handlePress = () => {
    // Navigiert zur Detailseite und übergibt das Symbol als Parameter
    router.push({
      pathname: "/stock_details", 
      params: { symbol: item.symbol }
    });
  };

  return (
    <Pressable 
      onPress={handlePress} 
      style={({ pressed }) => [
        styles.stockCard,
        { opacity: pressed ? 0.7 : 1 } // Visuelles Feedback beim Tippen
      ]}
    >
      <View>
        <Text style={styles.symbol}>{item.symbol}</Text>
        <Text style={styles.shares}>{item.shares.toFixed(4)} shares</Text>
      </View>
      <View style={styles.rightAlign}>
        <Text style={styles.price}>{item.value_eur.toFixed(2)} €</Text>
        <Text style={styles.marketPrice}>{item.price.toFixed(2)} € / share</Text>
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
  symbol: { fontSize: 18, fontWeight: 'bold' },
  shares: { fontSize: 14, color: '#6c757d' },
  rightAlign: { alignItems: 'flex-end' },
  price: { fontSize: 18, fontWeight: '600' },
  marketPrice: { fontSize: 12, color: '#adb5bd' }
});