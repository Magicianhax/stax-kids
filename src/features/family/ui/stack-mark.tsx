import { useState } from 'react'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { stackPaths } from './stack-path'

const GAP = 4

/** The Stax mark as wide as its card: one wavy layer per value. Decoration, so screen readers skip it. */
export function StackMark({ height, values }: { height: number; values: number[] }) {
  const { card, layers } = useTheme()
  const [width, setWidth] = useState(0)
  return (
    <View
      aria-hidden
      className="overflow-hidden"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height }}
    >
      {width ? (
        // Drawn slightly larger than the card, so only the gaps between layers show and no outline.
        <Svg height={height + GAP} style={{ marginLeft: -GAP }} width={width + GAP * 2}>
          {stackPaths(values, width + GAP * 2, height + GAP).map((path, i) => (
            <Path d={path} fill={layers[i % layers.length]} key={i} stroke={card} strokeWidth={GAP} />
          ))}
        </Svg>
      ) : null}
    </View>
  )
}
