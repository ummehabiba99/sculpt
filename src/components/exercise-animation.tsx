import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { Radius, useColors } from '@/constants/theme';
import { ANIMS, FALLBACK_ANIM, FLOOR, HEAD_RADIUS, J, poseAt, solvePose, VIEW_BOX, type Prop } from '@/data/poses';

const LIMB = 5.2;
const ASPECT = 104 / 100;

function chain(j: number[], ids: number[]): string {
  return ids.map((id, i) => `${i === 0 ? 'M' : 'L'}${j[id * 2].toFixed(1)} ${j[id * 2 + 1].toFixed(1)}`).join(' ') + ' ';
}

function nearPath(j: number[], view: number): string {
  let d = chain(j, [J.neck, J.hip]) + chain(j, [J.hpR, J.knR, J.ftR, J.toeR]) + chain(j, [J.shR, J.elR, J.haR]);
  // A front view shows both sides at full strength, plus the shoulder and hip lines.
  if (view === 1) {
    d +=
      chain(j, [J.shL, J.shR]) +
      chain(j, [J.hpL, J.hpR]) +
      chain(j, [J.hpL, J.knL, J.ftL, J.toeL]) +
      chain(j, [J.shL, J.elL, J.haL]);
  }
  return d;
}

function farPath(j: number[]): string {
  return chain(j, [J.hpL, J.knL, J.ftL, J.toeL]) + chain(j, [J.shL, J.elL, J.haL]);
}

/** Position on the animation timeline, sweeping from the first frame to the last and back. */
function useLoop(lastFrame: number, msPerFrame: number): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    const sweep = msPerFrame * lastFrame;
    let start: number | null = null;
    let handle = requestAnimationFrame(function tick(now: number) {
      start ??= now;
      const phase = ((now - start) / sweep) % 2;
      const linear = phase <= 1 ? phase : 2 - phase;
      // Ease in and out so the figure slows at the top and bottom of each rep.
      const eased = linear < 0.5 ? 2 * linear * linear : 1 - (-2 * linear + 2) ** 2 / 2;
      setT(eased * lastFrame);
      handle = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(handle);
  }, [lastFrame, msPerFrame]);
  return t;
}

interface FigureProps {
  /** Animation key from the exercise table. */
  anim: string;
  width: number;
  /** Position on the timeline. Whole numbers are key poses. */
  frame?: number;
  radius?: number;
}

/** One frame of an exercise. Cheap enough for long lists. */
export function ExerciseFigure({ anim: key, width, frame = 1, radius = Radius.md }: FigureProps) {
  const c = useColors();
  const anim = ANIMS[key] ?? FALLBACK_ANIM;
  const t = Math.min(frame, anim.frames.length - 1);
  const j = solvePose(anim.view, anim.anchor, anim.ik, poseAt(anim.frames, t));
  const limb = { strokeWidth: LIMB, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

  return (
    <View style={{ width, height: width * ASPECT, borderRadius: radius, backgroundColor: c.stage, overflow: 'hidden' }}>
      <Svg width={width} height={width * ASPECT} viewBox={VIEW_BOX}>
        <Line x1={4} y1={FLOOR + 3} x2={96} y2={FLOOR + 3} stroke={c.border} strokeWidth={1.2} strokeLinecap="round" />
        {anim.props.map((p: Prop, i) => {
          switch (p.k) {
            case 'rect':
              return <Rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx={1.5} fill={c.equipment} />;
            case 'line':
              return <Line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} stroke={c.equipment} strokeWidth={2} strokeLinecap="round" />;
            case 'dot':
              return <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill={c.equipment} />;
            case 'cable':
              return <Line key={i} x1={p.x} y1={p.y} x2={j[p.j * 2]} y2={j[p.j * 2 + 1]} stroke={c.equipment} strokeWidth={1.2} />;
            default:
              return null;
          }
        })}
        {anim.view === 0 && <Path d={farPath(j)} stroke={c.figureFar} {...limb} />}
        <Path d={nearPath(j, anim.view)} stroke={c.figure} {...limb} />
        <Circle cx={j[0]} cy={j[1]} r={HEAD_RADIUS} fill={c.primary} />
        {anim.props.map((p: Prop, i) =>
          p.k === 'plate' ? (
            <Circle key={i} cx={j[p.j * 2] + (p.dx ?? 0)} cy={j[p.j * 2 + 1] + (p.dy ?? 0)} r={p.r} fill={c.water} />
          ) : null
        )}
      </Svg>
    </View>
  );
}

/** Looping demonstration of an exercise. */
export function ExerciseAnimation({ anim: key, width }: Pick<FigureProps, 'anim' | 'width'>) {
  const anim = ANIMS[key] ?? FALLBACK_ANIM;
  const t = useLoop(anim.frames.length - 1, anim.ms);
  return <ExerciseFigure anim={key} width={width} frame={t} radius={Radius.lg} />;
}
