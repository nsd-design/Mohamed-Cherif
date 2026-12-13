import React from 'react';
import { inactiveRing, lightColors } from '@/theme/tokens';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';

/**
 * Jeu d'icônes SVG reproduisant les tracés du prototype
 * « Mohamed Chérif App.dc.html ». Aucune icône bitmap.
 */
export type IconProps = {
  size?: number;
  color?: string;
};

export function ChevronDown({ size = 22, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ChevronLeft({ size = 18, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ChevronRight({ size = 16, color = inactiveRing }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M9 6l6 6-6 6" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function DotsVertical({ size = 22, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx={12} cy={5} r={1.8} />
      <Circle cx={12} cy={12} r={1.8} />
      <Circle cx={12} cy={19} r={1.8} />
    </Svg>
  );
}

export function Search({ size = 18, color = lightColors.textFaint }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M21 21l-4.3-4.3" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function Check({ size = 18, color = lightColors.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function Play({ size = 14, color = lightColors.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M8 5.5v13l11-6.5-11-6.5z" />
    </Svg>
  );
}

export function Pause({ size = 22, color = lightColors.onPrimary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Rect x={6} y={4} width={4.2} height={16} rx={1.6} />
      <Rect x={13.8} y={4} width={4.2} height={16} rx={1.6} />
    </Svg>
  );
}

export function Volume({ size = 20, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M11 5L6 9H3v6h3l5 4V5z" fill={color} />
      <Path d="M15.5 8.5a5 5 0 010 7" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function Heart({ size = 21, color = lightColors.primary, filled = true }: IconProps & { filled?: boolean }) {
  const d = 'M12 21s-7.5-4.6-9.5-9A5.4 5.4 0 0112 6.5 5.4 5.4 0 0121.5 12c-2 4.4-9.5 9-9.5 9z';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={d} fill={filled ? color : 'none'} stroke={color} strokeWidth={filled ? 0 : 2} />
    </Svg>
  );
}

/** Reculer de 15 s : flèche circulaire anti-horaire + « 15 ». */
export function SkipBack15({ size = 22, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 12a9 9 0 109-9" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M3 4v5h5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <SvgText x={9} y={16} fontSize={8} fontWeight="800" fill={color}>
        15
      </SvgText>
    </Svg>
  );
}

/** Avancer de 15 s : flèche circulaire horaire + « 15 ». */
export function SkipForward15({ size = 22, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M21 12a9 9 0 11-9-9" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M21 4v5h-5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <SvgText x={7.5} y={16} fontSize={8} fontWeight="800" fill={color}>
        15
      </SvgText>
    </Svg>
  );
}

/** Piste précédente : triangle gauche + barre. */
export function PrevTrack({ size = 34, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M18 5v14l-9-7 9-7z" />
      <Rect x={5} y={5} width={2.6} height={14} rx={1.3} />
    </Svg>
  );
}

/** Piste suivante : triangle droit + barre. */
export function NextTrack({ size = 34, color = lightColors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M6 5v14l9-7-9-7z" />
      <Rect x={16.4} y={5} width={2.6} height={14} rx={1.3} />
    </Svg>
  );
}

/** Gros bouton play (icône blanche sur cercle primary). */
export function PlayLarge({ size = 30, color = lightColors.onPrimary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M8 5.5v13l11-6.5-11-6.5z" />
    </Svg>
  );
}

export function Download({ size = 16, color = lightColors.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 3v12" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M7 10l5 5 5-5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M5 19h14" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function Contrast({ size = 16, color = lightColors.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
      <Path d="M12 3a9 9 0 010 18z" fill={color} />
    </Svg>
  );
}

export function Help({ size = 16, color = lightColors.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
      <Path d="M9.2 9.3a2.8 2.8 0 015.4 1c0 1.9-2.6 2.2-2.6 3.8" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={12} cy={17.2} r={1.1} fill={color} />
    </Svg>
  );
}

export function Card({ size = 20, color = lightColors.onPrimary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={6} width={18} height={13} rx={2.5} stroke={color} strokeWidth={2} />
      <Path d="M3 10.5h18" stroke={color} strokeWidth={2} />
    </Svg>
  );
}
