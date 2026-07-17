import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useScrollFade } from '@/components/landing/useScrollFade';

const ITEMS = [
  {
    q: 'Er det gratis?',
    a: 'Du kan komme i gang gratis. Memberskab giver adgang til alt.',
  },
  {
    q: 'Kan jeg spille mod mine venner?',
    a: 'Ja. Opret en privat liga og invitér hvem du vil.',
  },
  {
    q: 'Hvor finder jeg podcasten?',
    a: 'I appen, på Spotify og Apple Podcasts — ny episode hver uge.',
  },
  {
    q: 'Virker det i browseren?',
    a: 'Ja. Web-medlemskab giver fuld adgang uden at downloade appen.',
  },
];

const FaqItem = ({ q, a, index }: { q: string; a: string; index: number }) => {
  const [open, setOpen] = useState(false);
  const ref = useScrollFade({ y: 20, delay: index * 0.09 });

  return (
    <Pressable ref={ref} style={styles.item} onPress={() => setOpen((v) => !v)}>
      <View style={styles.row}>
        <Text style={styles.q}>{q}</Text>
        <Text style={[styles.icon, open && styles.iconOpen]}>+</Text>
      </View>
      {open && <Text style={styles.a}>{a}</Text>}
    </Pressable>
  );
};

export const Faq = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const headingRef = useScrollFade({ y: 32 });

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <Text ref={headingRef} style={[styles.heading, isDesktop && styles.headingDesktop]}>
          Spørgsmål
        </Text>
        <View style={styles.list}>
          {ITEMS.map((item, i) => (
            <FaqItem key={item.q} index={i} {...item} />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#130019',
    paddingVertical: 100,
    paddingHorizontal: 28,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    _web: { maxWidth: 680, marginHorizontal: 'auto' as any, width: '100%' },
  },
  heading: {
    fontFamily: 'GoboldBold',
    fontSize: 36,
    color: '#FAF9FB',
    marginBottom: 56,
  },
  headingDesktop: { fontSize: 52 },
  list: {},
  item: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.07)',
    paddingVertical: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  q: {
    fontFamily: 'Lato',
    fontSize: 17,
    color: '#FAF9FB',
    flex: 1,
    paddingRight: 24,
    lineHeight: 26,
  },
  icon: {
    fontFamily: 'GoboldBold',
    fontSize: 20,
    color: 'rgba(255,255,255,0.3)',
    lineHeight: 26,
  },
  iconOpen: {
    color: '#DFB50C',
  },
  a: {
    fontFamily: 'Lato',
    fontSize: 15,
    color: 'rgba(250,249,251,0.45)',
    lineHeight: 26,
    marginTop: 16,
    maxWidth: 500,
  },
});
