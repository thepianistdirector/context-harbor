# What happens when you take context back?

Suppose you shared “use two spaces” with two coding assistants. You want to stop the first assistant reading it again. You might also want to remove the rule from your own archive. These are different decisions.

The current model can represent grants, expiry, revocation and local deletion. The controls and checks below are planned acceptance requirements. The model alone cannot enforce them.

## Three separate outcomes

- **Local removal.** Forgetting should remove the claim, original and correction text from the working archive. A forgotten record must stay absent on reopen. A deliberate new import of the same source creates a new record. Check that it does not restore the old correction history or remove identical words from a different source (CH-Q75). Source files, earlier backups and disk remnants may still exist.
- **Future access.** Revoking the first assistant should block its next read through Harbor, even in an open session. A second valid grant can still read the rule. Forgetting should stop both from reading that record again. A new import is evaluated under the grants in force at the time of the next read.
- **Already delivered.** Harbor cannot erase third-party copies already delivered to external model providers. A transcript, downloaded view or cached answer can outlive every grant. A refusal proves only that a new request was refused.

## Where permission ends

An assistant using a scoped connection must never learn counts, IDs or metadata for records outside its grant, including through conflicts, search, errors or logs. Only the owner should see why an item was hidden. Review every field in an allowed record too. A source path, correction or author can reveal something you did not intend to share.

The owner controls the device and chooses the files. A program with direct access to the archive can bypass a connection policy. Keep it outside untrusted tools' file access. Encryption can protect a locked backup. An authorized reader still sees plaintext.

## Threats and planned acceptance checks

| Threat | Protection or limit | Named check and expected observation |
|---|---|---|
| Overbroad grant | Preview the exact outgoing fields and narrow the scope before sending. | **Preview parity** · Add a synthetic personal rule. The project preview and delivery match byte for byte and omit the personal rule. |
| Replayed or cached client token | Recheck the grant and time on every read. | **Retry after revoke** · Retry A without restarting either transport. A gets the same refusal as an unknown client and B still reads. Repeat at expiry. |
| Malformed or hostile import | Read only named files, treat instructions as data and validate the whole batch first. | **Broken batch** · Include a bad file and a link to an unapproved neighbour. The neighbour stays unread and the archive hash stays unchanged. |
| Compromised local client | Limit each grant. Direct disk access and misuse of delivered content remain outside this guarantee. | **Client boundary** · A scoped test client cannot retrieve B's private rule. A saved copy of A's earlier response remains readable. |
| Lost recovery key | Keep a separate recovery copy under your control. No operator can recover a missing key. | **Wrong key** · Restore with a different key into an empty folder. Expect refusal and no plaintext files. |
| Secret inside an imported file | Preview and mask or exclude sensitive lines. Detection can miss a secret, so use synthetic fixtures. | **Marker check** · Put a fake credential in a rule. Check the stored data, diagnostics, preview and delivery for the marker. |
| Out-of-scope probing | Filter before counting, ranking or grouping records. Keep explanations local. | **Invisible neighbour** · Add a hidden contradiction. Compare complete response bytes before and after, including empty search results, errors and metadata. |
