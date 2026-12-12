# Connect an assistant to a decision view

These draft adapters use the same decision operations as the [offline workflow](decision-packs.md). Build with `npm run build`. Start with the synthetic notebook. No hosted model or account is included.

## Read through MCP

An owner-controlled host can launch this command with the repository as working directory and stdio connected to a compatible MCP client.

```sh
node dist/src/decisions/mcp.js fixtures/decisions/kite.json reader
```

Keep the launch configuration under owner control. The child reads a single named owner file and binds a fixed client at launch. Changing its client argument is equivalent to choosing another view. Do not let the recipient launch arbitrary processes or read owner files. Run each client separately. The process reads newline-delimited JSON-RPC. Only protocol replies go to stdout.

After initialization, ask for `grant.inspect` and then `memory.query` with `{"terms":"offline sync","language":"en"}`. Expect the source reference, rationale and conditions for reconsidering the decision. `context.preview` sends the full permitted view. Inspect the owner's preview **before** connecting. The standalone reader refuses proposals because no owner is attached to collect them.

## Embed local HTTP or MCP

An owner application can supply a fresh loader on every call. On Linux, create one HTTP endpoint per client. The endpoint lives on a Unix socket inside a private temporary directory. No TCP port, browser access, sign-in or provider token is required.

```js
import { decisionService } from "./dist/src/decisions/service.js"
import { localApi } from "./dist/src/decisions/http.js"
import { readText } from "./dist/src/decisions/files.js"

const service = decisionService(() => readText("fixtures/decisions/kite.json"))
const api = await localApi(service.bind("reader"))
try {
  console.log(api.path)
  // Pass this socket to the intended local client while the server is open.
} finally {
  await api.close()
}
```

Send a JSON POST to `/v1/call` with Content-Type `application/json` over that socket. Example body follows.

```json
{"method":"memory.query","args":{"terms":"offline sync","language":"en"}}
```

Socket isolation assumes the local OS account is trusted. Other processes running under that account can reach the socket. A remote URL, bearer authentication, persistent receipts and a provider-specific setup are outside this adapter.

For embedded stdio, pass the same bound function and streams to `serveMcp` from `dist/src/decisions/mcp.js`. The owner can collect suggestions through `service.pending()` when explicitly allowed. Use `bind(id, { readOnly: true })` to disable them even for a client allowed to suggest. Review and approval always stay outside these tools.

## Verify the boundary

```sh
npm run build
node --test dist/test/decision-transports.test.js
```

The test runs two fresh MCP processes and two HTTP endpoints. It compares the selected view, changes the synthetic owner's decision about future access and retries both clients on both transports without restarting. A's earlier copy remains readable. A's next calls fail. B still reads the identical selection. This is a compatibility rehearsal with test clients. It does not certify a named assistant integration.

## Ask why without an inference account

```sh
node dist/src/decisions/cli.js ask fixtures/decisions/kite.json reader es "When should we reconsider offline sync?"
```

The embedded assistant runs a small nearest-neighbour classifier on the device. It compares the English question with a fixed set of example questions and selects a field to quote. Include the subject, such as "offline sync", in the question. The response language selects existing author-supplied wording. The assistant never translates on its own or contacts a model provider. Use `decision.ask` with `question` and `language` from the module, HTTP or MCP to ask the same question.

A quoted response includes the source. An unresolved response returns the competing evidence. An unsupported intent, ambiguous subject or missing translation may yield `insufficient_evidence`. The classifier is a limited aid for retrieval. It can select the wrong field or miss a premise. Inspect the exact source before acting. A similarity score is never a truth score. No question, model output or edit is saved as a new decision by this operation.
