import test from 'node:test';
import assert from 'node:assert/strict';
import {feedbackSuggestions} from '../interaction-helpers.js';

test('excluded work cues never supply recommendations',()=>{
  for(const text of ['想要更有电影感，别太像工作汇报','不要工作汇报，想要电影感','cinematic, not a work presentation']){
    assert.deepEqual(feedbackSuggestions(text).choices.map(c=>c.value),['risograph','japanese']);
  }
  assert.ok(feedbackSuggestions('别太像工作汇报').choices.every(c=>c.compare));
  assert.deepEqual(feedbackSuggestions('电影感，别用双色印刷').choices.map(c=>c.value),['japanese']);
});
