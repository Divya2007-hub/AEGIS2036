import React from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function StressChart({ series }) {
  return <ResponsiveContainer width="100%" height="100%"><LineChart data={series} margin={{ right: 20, top: 14, left: 0 }} accessibilityLayer>
    <CartesianGrid stroke="#283751" strokeDasharray="3 4"/><XAxis dataKey="year" tickFormatter={value => 'Year ' + value} stroke="#a4b5cf"/><YAxis domain={[0, 100]} width={38} stroke="#a4b5cf"/><Tooltip labelFormatter={value => 'Year ' + value} contentStyle={{ background: '#101a2d', borderColor: '#334563' }}/><Legend/>
    <Line type="monotone" dataKey="No action" stroke="#ad9bff" strokeWidth={3} isAnimationActive={false}/><Line type="monotone" dataKey="With action" stroke="#52e3ec" strokeWidth={3} isAnimationActive={false}/>
  </LineChart></ResponsiveContainer>
}
