export type ComponentEntry = {
  name: string;
  slug: string;
};

function entry(name: string): ComponentEntry {
  const slug = name
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, '');
  return { name, slug };
}

// Must match the .tsx files in rn-ui-kit/
export const RN_COMPONENTS: ComponentEntry[] = [
  entry('AuthFlipCard'),
  entry('BottomBar'),
  entry('BottomSheet'),
  entry('BuyButton'),
  entry('CardCarousel'),
  entry('CartButton'),
  entry('Collapsible'),
  entry('DarkLoginBox'),
  entry('ExpandedTabs'),
  entry('FlipCard'),
  entry('IconSymbol'),
  entry('ImageCarousel'),
  entry('ImageSwiper'),
  entry('LoginForm'),
  entry('PurpleLoginForm'),
  entry('SegmentedControl'),
  entry('Sidebar'),
  entry('SignInCard'),
  entry('SubscribeCard'),
  entry('ThemedText'),
  entry('ThemedView'),
  entry('WelcomeBackForm'),
];

// Must match the .tsx files in web-ui-kit/
export const WEB_COMPONENTS: ComponentEntry[] = [
  entry('AuthFlipCard'),
  entry('BottomBar'),
  entry('BottomSheet'),
  entry('BrutalistTaskCard'),
  entry('BuyButton'),
  entry('CardCarousel'),
  entry('CartButton'),
  entry('ChatBotCard'),
  entry('Collapsible'),
  entry('DarkLoginBox'),
  entry('Dock'),
  entry('ExpandedTabs'),
  entry('FileUpload'),
  entry('FlipCard'),
  entry('Icon'),
  entry('ImageCarousel'),
  entry('ImageSwiper'),
  entry('InfiniteGrid'),
  entry('LoginForm'),
  entry('PurpleLoginForm'),
  entry('SegmentedControl'),
  entry('Sidebar'),
  entry('SignInCard'),
  entry('SubscribeCard'),
  entry('ThemedText'),
  entry('ThemedView'),
  entry('WelcomeBackForm'),
];

/** Extra files a component needs when it is copied on its own (keyed by module name). */
export const PLATFORM_VARIANTS: Record<string, string[]> = {
  IconSymbol: ['IconSymbol.ios.tsx'],
};

/** Packages every app using the kit already has; never reported as missing. */
export const BUILTIN_PACKAGES = new Set(['react', 'react-dom', 'react-native']);

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

export function findClosest(slug: string, components: ComponentEntry[]): ComponentEntry | null {
  let best: ComponentEntry | null = null;
  let bestDist = Infinity;
  for (const c of components) {
    const dist = levenshtein(slug, c.slug);
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return bestDist <= 3 ? best : null;
}
