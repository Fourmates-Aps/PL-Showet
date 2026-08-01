import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Episode } from '@/types/Content';
import { ContentCard } from '@/components/landing/ContentCard';

const SkeletonCell = () => (
  <View style={styles.skeletonCard}>
    <View style={styles.skeletonImg} />
    <View style={styles.skeletonBody}>
      <View style={[styles.skeletonBar, { width: '40%' }]} />
      <View style={[styles.skeletonBar, { width: '85%' }]} />
      <View style={[styles.skeletonBar, { width: '60%' }]} />
    </View>
  </View>
);

interface ContentGridSectionProps {
  items?: Episode[];
  isLoading: boolean;
  heading?: string;
  emptyText: string;
  onItemPress?: (item: Episode) => void;
}

/** Responsive grid of content cards with loading + empty states. */
export const ContentGridSection = ({ items, isLoading, heading, emptyText, onItemPress }: ContentGridSectionProps) => (
  <View style={styles.section}>
    <View style={styles.inner}>
      {!!heading && <Text style={styles.heading}>{heading}</Text>}

      {isLoading ? (
        <View style={styles.grid}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <SkeletonCell key={`skeleton-${i}`} />
          ))}
        </View>
      ) : items && items.length > 0 ? (
        <View style={styles.grid}>
          {items.map((item) => (
            <ContentCard key={item.id} item={item} onPress={onItemPress} />
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>{emptyText}</Text>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#0D0013',
    paddingVertical: 64,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 24,
    color: '#FAF9FB',
    letterSpacing: 0.3,
    marginBottom: 28,
  },
  grid: {
    gap: 16,
    _web: {
      display: 'grid' as any,
      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' as any,
      gap: 16,
    },
  },
  empty: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.45)',
    textAlign: 'center',
    paddingVertical: 40,
  },
  skeletonCard: {
    backgroundColor: '#1A0028',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  skeletonImg: {
    width: '100%',
    aspectRatio: 16 / 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  skeletonBody: {
    padding: 16,
    gap: 10,
  },
  skeletonBar: {
    height: 12,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
});
