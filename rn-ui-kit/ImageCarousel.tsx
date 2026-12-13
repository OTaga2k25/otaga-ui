'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';

export interface ImageCarouselPerson {
  name: string;
  title: string;
  img: string;
}

export interface ImageCarouselProps {
  persons: ImageCarouselPerson[];
  height?: number;
  style?: ViewStyle;
}

const COLLAPSED_FLEX = 1;
const EXPANDED_FLEX  = 6;

export function ImageCarousel({ persons, height = 340, style }: ImageCarouselProps) {
  const initial = Math.floor(persons.length / 2);
  const [active, setActive] = useState(initial);

  // One pair of animated values per index, created on demand so the list can grow
  const anims = useRef<{ flex: Animated.Value; text: Animated.Value }[]>([]);
  const animFor = (i: number) => {
    if (!anims.current[i]) {
      const on = i === active;
      anims.current[i] = {
        flex: new Animated.Value(on ? EXPANDED_FLEX : COLLAPSED_FLEX),
        text: new Animated.Value(on ? 1 : 0),
      };
    }
    return anims.current[i];
  };

  // Keep the active index valid if the list shrinks
  useEffect(() => {
    if (persons.length > 0 && active >= persons.length) handleSelect(persons.length - 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persons.length]);

  const handleSelect = (index: number) => {
    if (index === active) return;
    const prev = animFor(active);
    const next = animFor(index);

    Animated.parallel([
      // Collapse old
      Animated.spring(prev.flex, { toValue: COLLAPSED_FLEX, useNativeDriver: false, damping: 15 }),
      Animated.timing(prev.text, { toValue: 0, duration: 150, useNativeDriver: false }),
      // Expand new
      Animated.spring(next.flex, { toValue: EXPANDED_FLEX, useNativeDriver: false, damping: 15 }),
      Animated.timing(next.text, { toValue: 1, duration: 400, delay: 150, useNativeDriver: false }),
    ]).start();

    setActive(index);
  };

  if (persons.length === 0) return null;

  return (
    <View style={[styles.container, { height }, style]}>
      {persons.map((person, i) => {
        const isActive = active === i;
        return (
          <Animated.View key={`${i}-${person.name}`} style={[styles.item, { flex: animFor(i).flex }]}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => handleSelect(i)}
              accessibilityRole="button"
              accessibilityLabel={`${person.name}, ${person.title}`}
              accessibilityState={{ selected: isActive }}
              style={StyleSheet.absoluteFill}
            >
              <Image
                source={{ uri: person.img }}
                style={[
                  StyleSheet.absoluteFill,
                  { opacity: isActive ? 1 : 0.45 },
                ]}
                resizeMode="cover"
              />

              {/* Gradient overlay */}
              <View style={[styles.gradient, { opacity: isActive ? 1 : 0 }]} />

              {/* Text */}
              <Animated.View style={[styles.textWrap, { opacity: animFor(i).text }]}>
                <Text style={styles.personTitle}>{person.title}</Text>
                <Text style={styles.personName}>{person.name}</Text>
              </Animated.View>
            </TouchableOpacity>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 340, // overridden by prop via inline style
    gap: 6,
    width: '100%',
  },
  item: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#111',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  gradient: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  textWrap: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    padding: 16,
  },
  personTitle: {
    color: '#e5e7eb',
    fontSize: 10,
    fontWeight: '300',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 4,
  },
  personName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
});
