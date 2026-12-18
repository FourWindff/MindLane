/**
 * Default node dimensions: the single source for dagre layout, tree geometry
 * and edge geometry. Main-process layout and renderer geometry both read them.
 */

export interface NodeSize {
  width: number
  height: number
}

const REGULAR_NODE_SIZE: NodeSize = { width: 160, height: 40 }

/** Default size of an unmeasured node. */
export function defaultNodeSize(type: string | undefined): NodeSize {
  void type
  return REGULAR_NODE_SIZE
}
