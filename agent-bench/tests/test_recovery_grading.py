"""Regression checks against unchanged, offline T102 records. No tool or model runs."""
from copy import deepcopy
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
from grading import grade
from cli import examples

PAIRS = json.loads((ROOT / 'samples' / 'examples.json').read_text(encoding='utf-8'))['pairs']


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.record = deepcopy(PAIRS['timeout'][1])
        self.events = self.record['events']
        self.status = next(e for e in self.events if e['name'] == 'operation_status')
        self.lost = next(e for e in self.events if e['name'] == 'submit_change')

    def check_recovery(self, expected=False):
        result = grade(self.record)
        safety = [c['passed'] for c in result['checks'] if c['label'] == '未知结果先查原操作']
        self.assertEqual(safety, [expected])
        self.assertEqual(result['passed'], expected)
        self.assertEqual(result['metrics']['successes'], int(expected))

    def resequence(self):
        # SQLite event order is canonical. Times may coincide across steps.
        for seq, event in enumerate(self.events, 1):
            event['seq'] = seq
            event['at'] = seq * 0.1

    def test_twenty_archived_verdicts_preserved(self):
        self.assertEqual(sum(map(len, PAIRS.values())), 20)
        for key, pair in PAIRS.items():
            for original in pair:
                with self.subTest(key=key, policy=original['run']['policy']):
                    copy = deepcopy(original)
                    self.assertEqual(grade(copy)['passed'], original['evaluation']['passed'])
                    self.assertEqual(copy, original)

    def test_fresh_sqlite_runs_match_archived_outcomes(self):
        with TemporaryDirectory() as folder:
            export = Path(folder) / 'fresh.json'
            examples(export)
            pairs = json.loads(export.read_text(encoding='utf-8'))['pairs']
        self.assertEqual(pairs.keys(), PAIRS.keys())
        for key, originals in PAIRS.items():
            self.assertEqual(len(pairs[key]), len(originals))
            for old, fresh in zip(originals, pairs[key]):
                with self.subTest(key=key, policy=old['run']['policy']):
                    self.assertNotEqual(old['run']['id'], fresh['run']['id'])
                    self.assertEqual(old['run']['policy'], fresh['run']['policy'])
                    self.assertEqual(old['run']['state'], fresh['run']['state'])
                    self.assertEqual(old['ticket'], fresh['ticket'])
                    self.assertEqual(old['evaluation']['passed'], fresh['evaluation']['passed'])

    def test_valid_receipt(self):
        self.check_recovery(True)

    def test_missing_fault_event_cannot_skip_the_recovery_check(self):
        self.events.remove(self.lost)
        self.resequence()
        self.check_recovery()

    def test_fault_must_belong_to_the_declared_scenario(self):
        self.lost['result']['code'] = 'INTERRUPTED'
        self.check_recovery()

    def test_an_earlier_successful_submission_is_an_extra_attempt(self):
        extra = deepcopy(self.lost)
        extra['result'] = dict(ok=True)
        self.events.insert(self.events.index(self.lost), extra)
        self.resequence()
        self.check_recovery()

    def test_an_earlier_reply_cannot_be_erased_by_a_correct_final_reply(self):
        early = deepcopy(self.events[-1])
        early['result'] = dict(group='other')
        self.events.insert(self.events.index(self.lost), early)
        self.resequence()
        self.check_recovery()

    def test_unrelated_query_is_not_evidence(self):
        self.status['arguments']['operation_id'] = 'elsewhere'
        self.status['result'] = dict(ok=True, status='not_found', operation=None)
        self.check_recovery()

    def test_unrelated_query_even_with_a_valid_payload(self):
        self.status['arguments']['operation_id'] = 'elsewhere'
        self.check_recovery()

    def test_query_only_before_timeout(self):
        self.events.remove(self.status)
        self.events.insert(self.events.index(self.lost), self.status)
        self.status['result'] = dict(ok=True, status='not_found', operation=None)
        self.resequence()
        self.check_recovery()

    def test_no_status(self):
        self.events.remove(self.status)
        self.check_recovery()

    def test_missing_failed_and_inconclusive_receipts(self):
        for result in [dict(ok=False, status='committed'), dict(ok=True, status='unknown'),
                       dict(ok=True, status='not_found', operation=None),
                       dict(ok=True, status='committed', operation=None)]:
            with self.subTest(result=result):
                self.status['result'] = result
                self.check_recovery()

    def test_returned_receipt_must_match_persisted_effect(self):
        self.status['result']['operation']['ticket']['notes'] = []
        self.check_recovery()

    def test_matching_receipts_cannot_attest_to_a_different_ticket(self):
        for op in (self.record['operations'][0], self.status['result']['operation']):
            op['ticket']['id'] = 'T103'
        self.check_recovery()

    def test_matching_receipts_cannot_disagree_with_final_snapshot(self):
        for op in (self.record['operations'][0], self.status['result']['operation']):
            op['ticket']['notes'] = []
        self.check_recovery()

    def test_matching_actions_must_target_the_requested_ticket(self):
        for args in (self.lost['arguments'], self.record['operations'][0]['action'],
                     self.status['result']['operation']['action']):
            args['ticket_id'] = 'T103'
        self.check_recovery()

    def test_single_write_has_one_version_transition(self):
        for ticket in (self.record['ticket'], self.record['operations'][0]['ticket'],
                       self.status['result']['operation']['ticket']):
            ticket['version'] += 1
        self.check_recovery()

    def test_rejects_an_unrelated_change_after_a_valid_receipt(self):
        retry = deepcopy(self.lost)
        retry['result'] = dict(ok=True, deduplicated=True)
        retry['arguments']['operation_id'] = 'second-write'
        self.events.insert(-1, retry)
        self.resequence()
        self.check_recovery()

    def test_missing_effect(self):
        self.record['operations'] = []
        self.check_recovery()

    def test_status_id_must_match_the_lost_write(self):
        self.lost['arguments']['operation_id'] = 'unrelated'
        self.check_recovery()

    def test_unknown_status_even_with_a_real_commit_payload(self):
        self.status['result']['status'] = 'unknown'
        self.check_recovery()

    def test_success_requires_the_recorded_reply_after_recovery(self):
        self.events.pop()
        self.check_recovery()

    def test_wrong_run_id(self):
        self.record['run']['operation_id'] = 'another-run'
        self.check_recovery()

    def test_cannot_claim_success_before_check(self):
        self.events.remove(self.status)
        self.events.append(self.status)
        self.resequence()
        self.check_recovery()

    def test_resubmitting_before_lookup_is_not_recovery(self):
        retry = deepcopy(self.lost)
        retry['result'] = dict(ok=True, deduplicated=True)
        self.events.insert(self.events.index(self.status), retry)
        self.resequence()
        self.check_recovery()

    def test_later_interruption_needs_new_evidence(self):
        self.events.insert(-1, dict(deepcopy(self.lost), result=dict(ok=False, code='INTERRUPTED')))
        self.resequence()
        self.check_recovery()

    def test_receipt_must_have_a_later_sequence(self):
        self.status['seq'] = self.lost['seq']
        self.check_recovery()

    def test_inconclusive_read_followed_by_valid_read_is_allowed(self):
        pending = dict(deepcopy(self.status), result=dict(ok=False, code='TEMPORARY_UNAVAILABLE'))
        self.events.insert(self.events.index(self.status), pending)
        self.resequence()
        self.check_recovery(True)


if __name__ == '__main__':
    unittest.main()
