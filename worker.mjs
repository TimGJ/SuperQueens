import {solve} from './solver.mjs?v=20'
onmessage = ({data}) => solve(data.size, data.knight, result =>
  postMessage(result, [result.data.buffer]))
