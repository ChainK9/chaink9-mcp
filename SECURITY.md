# Security

`chaink9-mcp` holds a wallet key, so it is built to spend as little and as narrowly as it can.

- **The key stays on your machine.** It is read from `CHAINK9_PRIVATE_KEY` and used only to sign x402
  payments. It is never sent anywhere, written to disk or logged.
- **It pays only ChainK9.** A payment request that names any other payee or another network is
  refused before anything is signed, and tool calls only go to plain paths on `api.chaink9.com`.
- **Spending has two caps.** `CHAINK9_MAX_USD_PER_CALL` (default $0.05) and `CHAINK9_MAX_USD_PER_DAY`
  (default $1, counted in `~/.chaink9-mcp/spend.json`). A limit that is not a plain number stops all
  payments instead of switching the cap off. A call that fails costs nothing.
- **Use a dedicated wallet** with only a few dollars in it, never one that holds other funds.
- **Network:** tool calls go to `https://api.chaink9.com`. With `CHAINK9_PAY_NETWORK=bsc`, the server
  also reads the Permit2 allowance from a public BSC RPC. Nothing else.
- **Results are checks, not advice.** A token with no trap found can still lose value. See the README.

## Reporting

- Bugs: open an issue.
- Anything about the key, payments or spending you would rather not post publicly: email
  hello@chaink9.com.

Never put a private key, API key or RPC URL with a key in issues, logs or pull requests.
