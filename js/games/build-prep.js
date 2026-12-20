// BP 전치사 문장 — 우리말 뜻을 보고 문장을 조립. 뜻이 다른 전치사 조각 2개가 섞여 있다(문제는 core/grammar.js)
import { makeBuildGame } from './build-core.js';
export default makeBuildGame({ id: 'BP', decoys: 2 });
