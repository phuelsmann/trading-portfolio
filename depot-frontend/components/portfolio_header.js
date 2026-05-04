import { StyleSheet, Text, View } from 'react-native';

export const PortfolioHeader = ({ totalValue }) => (
  <View style={styles.header}>
    <Text style={styles.title}>Mein Depot</Text>
    <Text style={styles.totalValue}>
      {totalValue?.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }) || "0,00 €"}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  header: { 
    padding: 20, 
    backgroundColor: '#fff', 
    alignItems: 'center', 
    borderBottomWidth: 1, 
    borderBottomColor: '#eee' 
  },
  title: { fontSize: 16, color: '#666' },
  totalValue: { fontSize: 32, fontWeight: 'bold' }
});