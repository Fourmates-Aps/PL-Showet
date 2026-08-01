import { Linking, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const open = (url: string) => () => {
  Linking.openURL(url);
};

export const LandingFooter = () => (
  <View style={styles.container}>
    <Text style={styles.copy}>© 2026 PL Showet</Text>
    <View style={styles.links}>
      <Pressable onPress={open('https://plshowet.dk/privatlivspolitik/')}>
        <Text style={styles.link}>Privatlivspolitik</Text>
      </Pressable>
      <Text style={styles.sep}>·</Text>
      <Pressable onPress={open('mailto:info@plshowet.dk')}>
        <Text style={styles.link}>Kontakt</Text>
      </Pressable>
      <Text style={styles.sep}>·</Text>
      <Pressable onPress={open('https://plshowet.dk/betingelser/')}>
        <Text style={styles.link}>Vilkår</Text>
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D0013',
    paddingVertical: 28,
    paddingHorizontal: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    flexWrap: 'wrap',
    gap: 12,
  },
  copy: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: 'rgba(255,255,255,0.2)',
  },
  links: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  link: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: 'rgba(255,255,255,0.25)',
  },
  sep: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: 'rgba(255,255,255,0.1)',
  },
});
