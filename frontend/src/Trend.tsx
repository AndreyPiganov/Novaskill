import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import { months } from './analytics'

export default function Trend({ selected }: { selected: number }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={months} margin={{ top: 12, bottom: 0, right: 28, left: 0 }}>
        <defs>
          <linearGradient id="tint" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2454d6" stopOpacity=".16" />
            <stop offset="100%" stopColor="#2454d6" stopOpacity=".01" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#e1e5eb" strokeDasharray="4 4" />
        <XAxis
          dataKey="name"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          interval={0}
          tick={{ fontSize: 13, fill: '#505966' }}
          height={32}
        />
        <YAxis
          domain={[0, 200]}
          ticks={[0, 50, 100, 150, 200]}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: '#656f7f' }}
          width={36}
          tickMargin={10}
        />
        <ReferenceLine x={months[selected].name} stroke="#8aa7ef" strokeDasharray="4 4" />
        <Tooltip
          isAnimationActive={false}
          cursor={{ stroke: '#a4acba' }}
          contentStyle={{ borderRadius: 10, borderColor: '#e1e5eb', fontSize: 14 }}
        />
        {(['warm', 'hot'] as const).map((key) => (
          <Area
            key={key}
            type="monotone"
            dataKey={key}
            name={key === 'warm' ? 'Тёплые контакты' : 'Горячие заявки'}
            isAnimationActive={false}
            fillOpacity={1}
            fill={key === 'warm' ? 'url(#tint)' : 'none'}
            stroke={key === 'warm' ? '#2454d6' : '#56677f'}
            strokeWidth={2.5}
            dot={({ cx, cy, index, stroke }) => (
              <circle
                key={index}
                cx={cx}
                cy={cy}
                r={index === selected ? 5 : 3.5}
                fill={index === selected ? stroke : 'white'}
                stroke={stroke}
                strokeWidth={2}
              />
            )}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}
