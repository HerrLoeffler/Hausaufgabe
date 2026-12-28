# GC-RELEASE-06 / GC-RESTORE-01 — public UI checks

This change adds five original public UI snapshots, seven proposed UI snapshots and checksums for exactly those twelve files. It changes no application source, deployment configuration or existing workflow.

The isolated workflow runs Node 22 and the existing locked jsdom dependency with dependency scripts disabled. It has read-only contents permission, retains no checkout credentials and uses no provider, browser process or deployment step. Its only output artifact contains the tested source commit, the limited test scope and result.

Tests cover exact snapshot checksums, approved label substitutions and asset links, a hidden-parent action, the original settings control and an editor back action. DOM listeners in these tests are synthetic counters. Passing tests do not establish full application, authentication, browser layout, accessibility, device or release acceptance. Those checks and independent review remain separate requirements.

The existing public parent supplies the test dependency context. It is not asserted to be an exact source of the complete running application. This task does not grant publication or deployment authority.
