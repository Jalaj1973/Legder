import Svg, { Circle } from "react-native-svg";
export function Ring({ data }: { data: { value: number; color: string }[] }) {
  const total = data.reduce((n, x) => x.value + n, 0);
  let offset = 0;
  return (
    <Svg width={148} height={148} viewBox="0 0 148 148">
      <Circle
        cx={74}
        cy={74}
        r={61}
        fill="none"
        stroke="#dce1f0"
        strokeWidth={17}
      />
      {data.map((x, i) => {
        const len = (x.value / total) * 383.27;
        const start = offset;
        offset += len;
        return (
          <Circle
            key={i}
            cx={74}
            cy={74}
            r={61}
            fill="none"
            stroke={x.color}
            strokeWidth={17}
            strokeDasharray={[Math.max(0.01, len - 3), 384]}
            strokeDashoffset={-start}
            transform="rotate(-90 74 74)"
          />
        );
      })}
    </Svg>
  );
}
