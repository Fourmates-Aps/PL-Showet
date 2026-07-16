import { Image, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';

export const NavBar = () => (
  <View style={styles.container}>
    <Image
      source={{ uri: '/images/plshowetTopLogo.png' }}
      style={styles.logo}
      resizeMode="contain"
    />
    <Pressable onPress={() => router.push('/auth')} style={styles.loginButton}>
      <Text style={styles.loginText}>Log ind</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    _web: {
      paddingHorizontal: 48,
    },
  },
  logo: {
    width: 140,
    height: 40,
  },
  loginButton: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  loginText: {
    fontFamily: 'Lato',
    color: '#FAF9FB',
    fontSize: 14,
  },
});
