import { Fragment } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/**
 * A legal document block. `heading` is optional (the lead-in of a page has
 * none). `level` picks the heading weight. `body` is an ordered list of
 * paragraphs; a paragraph beginning with "- " renders as a bullet.
 */
export interface LegalBlock {
  heading?: string;
  level?: 2 | 3;
  body: string[];
}

const BULLET = '- ';

/**
 * Renders a legal/policy document (terms, privacy) in the landing theme:
 * a constrained reading column on the dark clubhouse background, gold section
 * headings, quiet body copy, and bullet handling. Content is passed in so the
 * exact legal text lives with each route, not here.
 */
export const LegalDoc = ({ blocks }: { blocks: LegalBlock[] }) => (
  <View style={styles.section}>
    <View style={styles.inner}>
      {blocks.map((block, bi) => (
        <View key={bi} style={styles.block}>
          {!!block.heading &&
            (block.level === 3 ? (
              <Text style={styles.h3}>{block.heading}</Text>
            ) : (
              <Text style={styles.h2}>{block.heading}</Text>
            ))}
          {block.body.map((para, pi) =>
            para.startsWith(BULLET) ? (
              <View key={pi} style={styles.bulletRow}>
                <Text style={styles.bulletDot}>•</Text>
                <Text style={styles.bulletText}>{para.slice(BULLET.length)}</Text>
              </View>
            ) : (
              <Fragment key={pi}>
                <Text style={styles.para}>{para}</Text>
              </Fragment>
            ),
          )}
        </View>
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#0D0013',
    paddingVertical: 56,
    paddingHorizontal: 24,
  },
  inner: {
    _web: {
      maxWidth: 760,
      marginHorizontal: 'auto' as any,
      width: '100%',
    },
  },
  block: {
    marginBottom: 32,
  },
  h2: {
    fontFamily: 'Anton',
    fontSize: 22,
    color: '#FAF9FB',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 14,
  },
  h3: {
    fontFamily: 'InterBold',
    fontSize: 16,
    color: '#D0AE55',
    letterSpacing: 0.3,
    marginBottom: 12,
  },
  para: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 26,
    color: 'rgba(250,249,251,0.62)',
    marginBottom: 14,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 26,
    color: '#D0AE55',
  },
  bulletText: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 15,
    lineHeight: 26,
    color: 'rgba(250,249,251,0.62)',
  },
});
