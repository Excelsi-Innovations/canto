
import type {
  BoxOptions,
  TextOptions,
  LayoutOptions
} from '@opentui/core';
import 'react';

// Extract Base Layout Props which seem to be mixed into everything
interface BaseProps extends Partial<LayoutOptions> {
    id?: string;
    key?: React.Key;
    ref?: any;
    children?: React.ReactNode;
}

// Box
export interface BoxProps extends BaseProps, Omit<BoxOptions, 'children'> {
    // Add specific Box props if missing from Options or renamed in React
    style?: any;
    width?: number | string;
    height?: number | string;
    border?: any; // Allow array or object
    borderStyle?: string;
}

// Text
export interface TextProps extends BaseProps, Omit<TextOptions, 'children' | 'content'> {
    color?: string;
    dimColor?: boolean;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
    backgroundColor?: string; // allow setting background on text, matches Ink API
    wrap?: "none" | "char" | "word";
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      box: BoxProps;
      text: TextProps;

      code: any;
      diff: any;
      markdown: any;
      input: any;
      select: any;
      textarea: any;
      scrollbox: any;
      'ascii-font': any;
      'tab-select': any;
      'line-number': any;
      span: TextProps;
      br: any;
      b: TextProps;
      strong: TextProps;
      i: TextProps;
      em: TextProps;
      u: TextProps;
      a: TextProps & { href?: string };
    }
  }
}
