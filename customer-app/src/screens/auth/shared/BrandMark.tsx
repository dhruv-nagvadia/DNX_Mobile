import React from 'react';
import { Image } from 'react-native';

export const BRAND_BLUE = '#2563EB';

interface BrandMarkProps {
  size?: number;
}

const LOGO = require('../../../../assets/brand/logo-mark.png');

/** Saral logo mark: the navy "D" app icon. */
export function BrandMark({ size = 56 }: BrandMarkProps) {
  return (
    <Image
      source={LOGO}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
    />
  );
}
