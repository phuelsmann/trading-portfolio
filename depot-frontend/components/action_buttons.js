import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
// Wir importieren die Ionicons für schicke Symbole
import { Ionicons } from '@expo/vector-icons';

export const ActionButtons = () => {
  return (
    <View style={styles.bottomBar}>
      <Link href="/add_transaction" asChild>
        <Pressable style={styles.actionItem}>
          <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
          <Text style={[styles.text, { color: '#007AFF' }]}>Kauf</Text>
        </Pressable>
      </Link>

      <Link href="/add_saving_plan" asChild>
        <Pressable style={styles.actionItem}>
          <Ionicons name="calendar-outline" size={24} color="#34C759" />
          <Text style={[styles.text, { color: '#34C759' }]}>Sparplan</Text>
        </Pressable>
      </Link>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 20, // Platz für die Home-Bar beim iPhone
    borderTopWidth: 1,
    borderTopColor: '#eee',
    // Schatten nach oben
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});