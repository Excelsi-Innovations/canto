
import React from 'react';
import type { BoxProps, TextProps } from '../../../types/opentui-jsx';

// Wrapper to avoid intrinsic element type conflicts (e.g. <text> vs SVG)
// and to normalize props if needed.

export const Box = React.forwardRef<any, BoxProps>((props, ref) => {
  return <box ref={ref} {...props} />;
});

export const Text = React.forwardRef<any, TextProps>((props, ref) => {
  // Cast to any to bypass SVG attribute checks if augmentation failed
  return <text ref={ref} {...(props as any)} />;
});
