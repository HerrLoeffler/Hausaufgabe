import test from 'node:test';import assert from 'node:assert/strict';import {wilmaAutomaticPaidPolicy} from './wilma-auto-review.mjs';
test('new ordering support never silently starts paid work on results open',()=>{assert.equal(wilmaAutomaticPaidPolicy({context:{allowAutomaticPaid:true},question:{type:'ordering'},submission:{submittedAt:Date.parse('2026-11-26T12:00:00Z')}}),false);});
