import { StyleSheet, Text, View } from 'react-native';

export const StockCard = ({ item }) => {
  return (
    <View style={styles.stockCard}>
      <View>
        <Text style={styles.symbol}>{item.symbol}</Text>
        <Text style={styles.shares}>{item.shares.toFixed(4)} shares</Text>
      </View>
      <View style={styles.rightAlign}>
        <Text style={styles.price}>{item.value_eur.toFixed(2)} €</Text>
        <Text style={styles.marketPrice}>{item.price.toFixed(2)} € / share</Text>
      </View>
    </View>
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