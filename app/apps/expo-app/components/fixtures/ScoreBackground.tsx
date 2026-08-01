import { Location } from "@/api/fixtures";
import * as color from "@/theme/color/core";
import { dimension } from "@/theme/dimension";
import { clubs } from "@/types/club";
import { getClub } from "@/utils/getClub";
import { cot } from "@/utils/trigonometry";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Stop } from "react-native-svg";

const h = dimension.fixtures.height;
const w = dimension.fixtures.scoreWidth;
const m = h / 2;
const x = cot(90 - dimension.angle.l) * m;

const gradient = {
  start: {
    x: h * 0.07,
    y: h * 0.15,
  },
  end: {
    x: h * 0.97,
    y: h * 0.8,
  },
};

const shape: Record<Location, string> = {
  [Location.HOME]: `M0 0L${w} 0L${w} ${h}L${x} ${h}L0 ${m}L${x} ${m}L0 0`,
  [Location.AWAY]: `M0 0L${w - x} 0L${w} ${m}L${w - x} ${m}L${w} ${h}L0 ${h}L0 0`,
};

type ScoreBackgroundProps = {
  shortName: keyof typeof clubs;
  location: Location;
};

export const ScoreBackground = ({ shortName, location }: ScoreBackgroundProps) => {
  const backgroundOpacity = getClub(shortName).colors.backgroundOpacity ?? 0.1;

  const path = shape[location];
  const isHome = location === Location.HOME;

  const gradientId = `${location}Gradient`;
  const shapeId = `${location}Shape`;

  return (
    <Svg viewBox={`0 0 ${w} ${h}`} style={{ width: w, height: h, mixBlendMode: "color-burn", minWidth: w }}>
      <G clipPath={`url(#${shapeId})`}>
        <Path fill={`url(#${gradientId})`} fillOpacity={backgroundOpacity} d={`M0 0L0 ${h}L${w} ${h}L${w} 0`} />
      </G>
      <Defs>
        <LinearGradient
          id={gradientId}
          x1={isHome ? gradient.start.x : w - gradient.start.x}
          y1={gradient.start.y}
          x2={isHome ? gradient.end.x : w - gradient.end.x}
          y2={gradient.end.y}
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopOpacity={0.4} stopColor={color.core["neutral-500"]} />
          <Stop offset="1" stopOpacity={1} stopColor={color.core["neutral-700"]} />
        </LinearGradient>
        <ClipPath id={shapeId}>
          <Path d={path} />
        </ClipPath>
      </Defs>
    </Svg>
  );
};
