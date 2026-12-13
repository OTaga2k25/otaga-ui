// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { SymbolWeight } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];
type IconMapping = Record<string, MaterialIconName>;
export type IconSymbolName = keyof typeof MAPPING;

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  'house.fill': 'home',
  'home.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  'chevron.left': 'chevron-left',
  'heart': 'favorite-outline',
  'bag': 'shopping-bag',
  'bag.fill': 'shopping-bag',
  'person': 'person-outline',
  'person.fill': 'person',
  'magnifyingglass': 'search',
  'checkmark': 'check',
  'settings': 'settings',
  'gearshape': 'settings',
  'gear': 'settings',
} as const satisfies IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  /** An SF Symbol name. Names without a Material mapping below show a "?" icon on Android and web. */
  name: IconSymbolName | (string & {});
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  const mapped = (MAPPING as Record<string, MaterialIconName>)[name];
  if (!mapped && __DEV__) {
    console.warn(`[IconSymbol] No Material icon mapped for "${name}". Add it to MAPPING in IconSymbol.tsx.`);
  }
  return <MaterialIcons color={color} size={size} name={mapped ?? 'help-outline'} style={style} />;
}
