"""Read a trusted, preview-pinned decision pack with no access to its notebook."""

import hashlib
import json
import sys


def answer(data, expected, language):
    if len(data) > 2**20 or hashlib.sha256(data).hexdigest() != expected:
        raise ValueError
    pack = json.loads(data.decode("utf-8"))
    if pack["format"] != "harbor.decision/1" or not pack["decisions"]:
        raise ValueError
    lines = []
    for decision in pack["decisions"]:
        text = decision
        if text["language"] != language:
            text = decision["translation"]
        if text["language"] != language or decision["kind"] != "sourced_fact":
            raise ValueError
        source = decision["source"]
        lines.extend([
            f'{decision["id"]} ({decision["standing"]}) · {source["sourceRef"]}',
            text["claim"], text["reason"], text["reopenWhen"],
        ])
    for conflict in pack["conflicts"]:
        lines.append("Unresolved: " + ", ".join(conflict["ids"]))
    return pack, "\n".join(lines)


if __name__ == "__main__":
    try:
        _, checksum, locale = sys.argv
        data = sys.stdin.buffer.read(2**20 + 1)
        _, summary = answer(data, checksum, locale)
        sys.stderr.buffer.write((summary + "\n").encode("utf-8"))
        sys.stdout.buffer.write(data)
    except (ValueError, KeyError, TypeError, IndexError, RecursionError):
        sys.exit("Invalid pack, digest or requested language.")
