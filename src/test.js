// Pruebas del motor. Uso: cd src && node test.js
const E=require('./engine.js');const bank=require('../data/ace_question_bank.json');const assert=require('assert');
assert.strictEqual(bank.length,336);
bank.forEach(q=>{assert(q.opts.length>=4);assert(q.ans.length);assert(q.ex.w&&q.ex.x&&q.ex.t&&q.ex.k&&q.ex.r)});
assert.strictEqual(E.mergeRanges([{from:1,to:20},{from:40,to:65},{from:100,to:120}],336).length,67);
assert.strictEqual(E.mergeRanges([{from:1,to:20},{from:10,to:30}],336).length,30);
assert(E.validateRange(0,5,336));assert(E.validateRange(5,337,336));assert(E.validateRange(9,3,336));assert.strictEqual(E.validateRange(3,9,336),null);
assert.strictEqual(E.buildSelection(bank,{source:'all',questionOrder:'original'}).length,336);
assert.strictEqual(new Set(E.buildSelection(bank,{source:'random',count:50})).size,50);
assert.deepStrictEqual(E.buildSelection(bank,{source:'ranges',ranges:[{from:330,to:336},{from:1,to:3}],questionOrder:'original'}),[1,2,3,330,331,332,333,334,335,336]);
const q96=bank[95];assert(E.isCorrect(q96,['E','B']));assert(!E.isCorrect(q96,['B']));assert(!E.isCorrect(q96,['B','E','A']));
const r=E.score([bank[0],bank[1],q96,bank[3]],{1:['C'],2:['A'],96:['B','E']},{points:2,passPct:70});
assert.deepStrictEqual([r.correct,r.wrong,r.unanswered,r.percent,r.score,r.maxScore,r.passed],[2,1,1,50,4,8,false]);
const r3=E.score(bank.slice(0,10),{1:['C'],2:['B'],3:['A'],4:['C'],5:['D'],6:['D'],7:['D']},{points:1,passPct:70});assert(r3.percent===70&&r3.passed);
console.log('TODAS LAS PRUEBAS DEL MOTOR PASARON');
