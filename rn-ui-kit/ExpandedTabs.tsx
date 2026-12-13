'use client';
import { type ReactNode, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';

export interface RNTabItem {
  title: string;
  icon: ReactNode;
  type?: never;
}

export interface RNTabSeparator {
  type: 'separator';
  title?: never;
  icon?: never;
}

export type RNExpandedTabItem = RNTabItem | RNTabSeparator;

export interface ExpandedTabsProps {
  tabs: RNExpandedTabItem[];
  activeColor?: string;
  style?: ViewStyle;
  onChange?: (index: number | null) => void;
}

export function ExpandedTabs({
  tabs,
  activeColor = '#22c55e',
  style,
  onChange,
}: ExpandedTabsProps) {
  const firstTab = tabs.findIndex((t) => t.type !== 'separator');
  const [selected, setSelected] = useState<number>(Math.max(0, firstTab));

  // One pair of animated values per index, created on demand so the tab list can grow
  const anims = useRef<{ width: Animated.Value; opacity: Animated.Value }[]>([]);
  const animFor = (i: number) => {
    if (!anims.current[i]) {
      const on = i === selected ? 1 : 0;
      anims.current[i] = { width: new Animated.Value(on), opacity: new Animated.Value(on) };
    }
    return anims.current[i];
  };

  const handleSelect = (index: number) => {
    if (index === selected) return;
    const prev = animFor(selected);
    const next = animFor(index);

    Animated.parallel([
      Animated.timing(prev.width,   { toValue: 0, duration: 120, useNativeDriver: false }),
      Animated.timing(prev.opacity, { toValue: 0, duration: 100, useNativeDriver: false }),
      Animated.timing(next.width,   { toValue: 1, duration: 200, useNativeDriver: false }),
      Animated.timing(next.opacity, { toValue: 1, duration: 200, useNativeDriver: false }),
    ]).start();

    setSelected(index);
    onChange?.(index);
  };

  const tint = withAlpha(activeColor);

  return (
    <View style={[styles.container, style]} accessibilityRole="tablist">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {tabs.map((tab, index) => {
          if (tab.type === 'separator') {
            return (
              <View
                key={`sep-${index}`}
                style={styles.separator}
              />
            );
          }

          const isActive = selected === index;

          return (
            <TouchableOpacity
              key={`${index}-${tab.title}`}
              activeOpacity={0.75}
              onPress={() => handleSelect(index)}
              accessibilityRole="tab"
              accessibilityLabel={tab.title}
              accessibilityState={{ selected: isActive }}
              style={[
                styles.tab,
                isActive && {
                  backgroundColor: tint(0x20),
                  borderColor: tint(0x60),
                },
              ]}
            >
              {/* Icon */}
              <View style={styles.iconWrap}>{tab.icon}</View>

              {/* Animated label */}
              <Animated.View style={{
                width: animFor(index).width.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 80],
                }),
                overflow: 'hidden',
              }}>
                <Animated.Text
                  style={[
                    styles.label,
                    { color: isActive ? '#111' : '#64748b', opacity: animFor(index).opacity },
                  ]}
                  numberOfLines={1}
                >
                  {' '}{tab.title}
                </Animated.Text>
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Adds an alpha channel to a #rgb / #rrggbb colour; other formats are returned unchanged. */
function withAlpha(color: string) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color)?.[1];
  const full = hex && (hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex);
  return (alpha: number) =>
    full ? `#${full}${alpha.toString(16).padStart(2, '0')}` : color;
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.3)',
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  iconWrap: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  separator: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(148,163,184,0.3)',
    marginHorizontal: 2,
  },
});
