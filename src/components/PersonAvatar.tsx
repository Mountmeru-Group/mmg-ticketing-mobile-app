// A person's initials in a circle: the audit log's People tab (40 dp) and one person's header (56 dp), 2026-12-03.
// The requester avatar's colours (colors.avatar.requester: brand red on its pale tint, 4.6:1). The name is always written
// beside it, so it is hidden from TalkBack.
import { Text, View } from 'react-native';

import { colors } from '@/theme';
import { initials } from '@/utils/format';

/** The initials grow with the system text size up to this, so two letters still fit the circle at 200 % text. */
const INITIALS_MAX_SCALE = 1.2;

export function PersonAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const tone = colors.avatar.requester;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="items-center justify-center rounded-full"
      style={{ width: size, height: size, backgroundColor: tone.bg }}
    >
      <Text
        maxFontSizeMultiplier={INITIALS_MAX_SCALE}
        className={size >= 56 ? 'text-lg font-bold' : 'text-sm font-bold'}
        style={{ color: tone.fg }}
      >
        {initials(name)}
      </Text>
    </View>
  );
}
