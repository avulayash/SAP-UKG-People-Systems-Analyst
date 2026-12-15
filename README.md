# Relay | People Systems Analyst portfolio

A fictional Sydney hospitality group opens Quay. HR transfers 12 employees, but the workforce system still assigns them to Cove. A separate leaver retains access. The objective is to restore venue alignment before roster publication and demonstrate independent access remediation.

## Run locally

With Node.js 24, run `node server.js` from this folder and open http://127.0.0.1:4389. Run `node --test test.js` for regression checks. No installations or credentials are needed. SQLite retains changes across restarts. Reset demo as Analyst to restore the fixture and clear its evidence.

## Five-minute interview demonstration

1. Start with 307 of 320 workers aligned. Compare W1040's HR site and target location. Open Location rules. QUAY is present in the approved directory but absent from the deployed crosswalk. Replaying unchanged records would leave the same problem.
2. As Analyst, deliberately propose SYD-02. Run mapping tests. Explain why a valid UKG code can still be wrong. The failed request cannot progress.
3. Create a replacement for SYD-04 and rerun. Inspect all four venues and the unknown-site hold. Switch to Payroll and accept UAT after checking the proposed destination and affected count.
4. Return to Analyst and release. The mapping and 12 updates commit together. Verify that only the access exception remains. Repeated release attempts are rejected.
5. Switch to Access admin. Disable W1052 and verify 320 of 320 aligned. Export audit JSON. As Analyst, demonstrate rollback. The 12 transfers return to the queue and the leaver remains disabled.

## Design and limitations

The local HTTP service validates workflow transitions and role labels. SQLite stores worker snapshots, location rules, change requests and audit events. Reconciliation joins on HR site and compares the target location against the deployed rule. The approved directory supplies independent expected results for configuration testing. Payroll acceptance is a simulated manual decision.

This is a training fixture with synthetic IDs. There are no live SAP or UKG connections. Role switching simulates responsibilities and provides no authentication. The audit log is resettable. Replay and rollback assume the fixed Cove cohort. The dashboard measures alignment in this snapshot only. It cannot establish actual payroll accuracy or savings.

For a production pilot, validate effective dates and multiple assignments, reconcile source and target extracts by stable assignment ID, capture pre-change values per worker, require authenticated approvers, retain immutable evidence and verify target acknowledgements before closure.

## Example stakeholder update after release

All 12 Quay transfers now match the approved venue directory. Payroll reviewed the mapping tests before release. The separate inactive account has been disabled. Operations can proceed with venue allocation checks. Payroll still needs to validate the next pay run.

