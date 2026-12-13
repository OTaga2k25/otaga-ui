'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

export interface ImageSwiperCard {
  id: number;
  imageUrl: string;
  title: string;
}

export interface ImageSwiperProps {
  cards: ImageSwiperCard[];
  cardWidth?: number;
  cardHeight?: number;
  style?: ViewStyle;
}

export function ImageSwiper({
  cards,
  cardWidth  = 256,
  cardHeight = 352,
  style,
}: ImageSwiperProps) {
  const [order, setOrder] = useState<number[]>(() =>
    Array.from({ length: cards.length }, (_, i) => i)
  );

  // Rebuild the stack when the list changes, otherwise old indexes point past the end
  const cardsKey = cards.map((c) => c.id).join('|');
  useEffect(() => {
    setOrder(Array.from({ length: cards.length }, (_, i) => i));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardsKey]);

  // Single shared position for the top card — reset after each swipe
  const position  = useRef(new Animated.ValueXY()).current;

  // The PanResponder is created once, so it reads the size through a ref
  const cardWidthRef = useRef(cardWidth);
  cardWidthRef.current = cardWidth;

  const rotate = position.x.interpolate({
    inputRange: [-cardWidth, 0, cardWidth],
    outputRange: ['-15deg', '0deg', '15deg'],
    extrapolate: 'clamp',
  });

  const topOpacity = position.x.interpolate({
    inputRange: [-cardWidth * 1.5, 0, cardWidth * 1.5],
    outputRange: [0, 1, 0],
    extrapolate: 'clamp',
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderMove: Animated.event(
        [null, { dx: position.x, dy: position.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (_, gesture) => {
        const width = cardWidthRef.current;
        if (Math.abs(gesture.dx) > width / 3) {
          const dir = Math.sign(gesture.dx);
          Animated.timing(position, {
            toValue: { x: dir * width * 2, y: gesture.dy },
            duration: 280,
            useNativeDriver: false,
          }).start(() => {
            position.setValue({ x: 0, y: 0 });
            setOrder(prev => [...prev.slice(1), prev[0]]);
          });
        } else {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
            friction: 5,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 5 }).start();
      },
    })
  ).current;

  const visible = order
    .filter((i) => i < cards.length)
    .slice(0, Math.min(4, cards.length));
  if (visible.length === 0) return null;

  return (
    <View style={[styles.container, { width: cardWidth + 32, height: cardHeight + 50 }, style]}>
      {[...visible].reverse().map((originalIndex, reversedI) => {
        const stackIndex = visible.length - 1 - reversedI;
        const isTop      = stackIndex === 0;

        return (
          <Animated.View
            key={cards[originalIndex].id}
            {...(isTop ? panResponder.panHandlers : {})}
            style={[
              styles.card,
              {
                width:  cardWidth,
                height: cardHeight,
                zIndex: 10 - stackIndex,
                opacity: isTop ? topOpacity : 1,
                transform: isTop
                  ? [
                      { translateX: position.x },
                      { translateY: position.y },
                      { rotate },
                    ]
                  : [
                      { scale: 1 - stackIndex * 0.04 },
                      { translateY: stackIndex * 10 },
                    ],
              },
            ]}
          >
            <Image
              source={{ uri: cards[originalIndex].imageUrl }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
            <View style={styles.titleBar}>
              <Text style={styles.titleText} numberOfLines={1}>
                {cards[originalIndex].title}
              </Text>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1e293b',
    borderWidth: 2,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  titleBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  titleText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
