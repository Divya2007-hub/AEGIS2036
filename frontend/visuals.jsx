import React from 'react'
import { Background, Controls, ReactFlow } from '@xyflow/react'

export default function GraphCanvas({ nodes, edges, onSelect }) {
  return <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.24 }}
    colorMode="dark" nodesDraggable={false} nodesConnectable={false}
    onNodeClick={(_, node) => onSelect(node.id)}
    onSelectionChange={({ nodes: selection }) => { if (selection.length) onSelect(selection[0].id) }}>
    <Background color="#273750" gap={20}/><Controls showInteractive={false}/>
  </ReactFlow>
}
