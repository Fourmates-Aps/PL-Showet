import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconArrowUpRight, IconX } from '@tabler/icons-react-native';

export const AnnouncementBar = () => {
  const [visible, setVisible] = useState(true);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  if (!visible) return null;

  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        <Text style={styles.label}>KONKURRENCE:</Text>
        {isDesktop && (
          <Text style={styles.text}>
            {'  '}Hver fredag trækker vi lod blandt vores betalende medlemmer!
          </Text>
        )}
        <Pressable style={styles.cta} onPress={() => router.push('/auth')}>
          <Text style={styles.ctaText}>TRÆK VINDEREN</Text>
        </Pressable>
        {isDesktop && (
          <Pressable onPress={() => router.push('/auth')} style={styles.link}>
            <Text style={styles.linkText}>Se præmier og tidligere vindere</Text>
            <IconArrowUpRight size={14} color="#0D0013" />
          </Pressable>
        )}
      </View>
      <Pressable onPress={() => setVisible(false)} style={styles.close}>
        <IconX size={16} color="#0D0013" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#DFB50C',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    zIndex: 200,
  },
  inner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  label: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 0.3,
  },
  text: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: '#0D0013',
  },
  cta: {
    backgroundColor: '#0D0013',
    borderRadius: 2,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  ctaText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#DFB50C',
    letterSpacing: 1,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  linkText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: '#0D0013',
  },
  close: {
    paddingLeft: 16,
  },
  closeIcon: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: '#0D0013',
  },
});
