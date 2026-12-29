import {solve} from './solver.mjs'
onmessage = ({data}) => solve(data.size, data.knight, result =>
  postMessage(result, [result.data.buffer]))
